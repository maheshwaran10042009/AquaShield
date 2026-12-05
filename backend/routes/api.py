from datetime import datetime, time, timedelta, timezone
from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from database import get_db
from models import LeakAlert, MonitoringHistory, Property, Sensor, User, WaterUsage, utc_now
from schemas import (
    DashboardRead,
    HistoryRead,
    LeakAlertRead,
    LoginRequest,
    PropertyRead,
    PropertyWrite,
    SensorCreate,
    SensorRead,
    TelemetryCreate,
    TokenRead,
    UserCreate,
    UserRead,
    UserUpdate,
    WaterUsageRead,
)
from security import (
    create_access_token,
    current_user,
    generate_sensor_token,
    hash_password,
    hash_sensor_token,
    verify_password,
    verify_sensor_token,
)

router = APIRouter(prefix="/api")


def _iso_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)


def _sensor_status(sensor: Sensor, now: datetime) -> str:
    if sensor.last_seen_at is None:
        return "offline"
    return "online" if now - _iso_utc(sensor.last_seen_at) <= timedelta(minutes=5) else "offline"


def _sensor_response(db: Session, sensor: Sensor) -> SensorRead:
    latest = db.scalar(
        select(MonitoringHistory)
        .where(MonitoringHistory.sensor_id == sensor.id)
        .order_by(MonitoringHistory.recorded_at.desc())
        .limit(1)
    )
    return SensorRead(
        id=sensor.id,
        sensor_code=sensor.sensor_code,
        name=sensor.name,
        location=sensor.location,
        status=_sensor_status(sensor, utc_now()),
        flow_lpm=latest.flow_lpm if latest else None,
        pressure_bar=latest.pressure_bar if latest else None,
        leak_detected=latest.leak_detected if latest else False,
        last_seen_at=sensor.last_seen_at,
        created_at=sensor.created_at,
    )


def _usage_response(usage: WaterUsage) -> WaterUsageRead:
    return WaterUsageRead(
        id=usage.id,
        sensor_id=usage.sensor_id,
        sensor_name=usage.sensor.name,
        location=usage.sensor.location,
        flow_lpm=usage.flow_lpm,
        volume_liters=usage.volume_liters,
        recorded_at=usage.recorded_at,
    )


def _alert_response(alert: LeakAlert) -> LeakAlertRead:
    return LeakAlertRead(
        id=alert.id,
        sensor_id=alert.sensor_id,
        sensor_name=alert.sensor.name,
        location=alert.sensor.location,
        message=alert.message,
        severity=alert.severity,
        acknowledged=alert.acknowledged,
        created_at=alert.created_at,
        resolved_at=alert.resolved_at,
    )


def _history_response(record: MonitoringHistory) -> HistoryRead:
    return HistoryRead(
        id=record.id,
        sensor_id=record.sensor_id,
        sensor_name=record.sensor.name,
        location=record.location,
        flow_lpm=record.flow_lpm,
        pressure_bar=record.pressure_bar,
        leak_detected=record.leak_detected,
        recorded_at=record.recorded_at,
    )


@router.get("/health")
def health():
    return {"status": "ok"}


@router.post("/auth/register", response_model=TokenRead, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    email = str(payload.email).lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account already exists for this email.")
    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        phone=payload.phone.strip(),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenRead(access_token=create_access_token(user.id), user=user)


@router.post("/auth/login", response_model=TokenRead)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == str(payload.email).lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    return TokenRead(access_token=create_access_token(user.id), user=user)


@router.get("/users/me", response_model=UserRead)
def get_profile(user: User = Depends(current_user)):
    return user


@router.put("/users/me", response_model=UserRead)
def update_profile(payload: UserUpdate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    user.full_name = payload.full_name.strip()
    user.phone = payload.phone.strip()
    db.commit()
    db.refresh(user)
    return user


@router.get("/properties", response_model=PropertyRead | None)
def get_property(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return db.scalar(select(Property).where(Property.user_id == user.id).order_by(Property.created_at).limit(1))


@router.put("/properties", response_model=PropertyRead)
def save_property(payload: PropertyWrite, db: Session = Depends(get_db), user: User = Depends(current_user)):
    prop = db.scalar(select(Property).where(Property.user_id == user.id).order_by(Property.created_at).limit(1))
    values = payload.model_dump()
    if prop is None:
        prop = Property(user_id=user.id, **values)
        db.add(prop)
    else:
        for field, value in values.items():
            setattr(prop, field, value)
    db.commit()
    db.refresh(prop)
    return prop


@router.get("/sensors", response_model=list[SensorRead])
def list_sensors(
    search: str | None = Query(default=None, max_length=160),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    query = select(Sensor).where(Sensor.user_id == user.id).order_by(Sensor.created_at.desc())
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.where(or_(Sensor.name.ilike(term), Sensor.location.ilike(term), Sensor.sensor_code.ilike(term)))
    return [_sensor_response(db, sensor) for sensor in db.scalars(query).all()]


@router.post("/sensors", response_model=SensorRead, status_code=status.HTTP_201_CREATED)
def create_sensor(payload: SensorCreate, db: Session = Depends(get_db), user: User = Depends(current_user)):
    if db.scalar(select(Sensor).where(Sensor.sensor_code == payload.sensor_code)):
        raise HTTPException(status_code=409, detail="That sensor ID is already registered.")
    prop = db.scalar(select(Property).where(Property.user_id == user.id).order_by(Property.created_at).limit(1))
    token = generate_sensor_token()
    sensor = Sensor(
        user_id=user.id,
        property_id=prop.id if prop else None,
        sensor_code=payload.sensor_code,
        name=payload.name.strip(),
        location=payload.location.strip(),
        token_hash=hash_sensor_token(token),
    )
    db.add(sensor)
    db.commit()
    db.refresh(sensor)
    response = _sensor_response(db, sensor)
    response.ingest_token = token
    return response


@router.get("/sensors/{sensor_id}", response_model=SensorRead)
def get_sensor(sensor_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    sensor = db.scalar(select(Sensor).where(Sensor.id == sensor_id, Sensor.user_id == user.id))
    if sensor is None:
        raise HTTPException(status_code=404, detail="Sensor not found.")
    return _sensor_response(db, sensor)


@router.post("/iot/telemetry", status_code=status.HTTP_201_CREATED)
def receive_telemetry(
    payload: TelemetryCreate,
    x_sensor_token: str | None = Header(default=None, alias="X-Sensor-Token"),
    db: Session = Depends(get_db),
):
    if not x_sensor_token:
        raise HTTPException(status_code=401, detail="Sensor token is required.")
    sensor = db.scalar(select(Sensor).where(Sensor.sensor_code == payload.sensor_id))
    if sensor is None or not verify_sensor_token(x_sensor_token, sensor.token_hash):
        raise HTTPException(status_code=401, detail="Invalid sensor credentials.")

    timestamp = _iso_utc(payload.timestamp) if payload.timestamp else utc_now()
    sensor.location = payload.location.strip()
    sensor.last_seen_at = timestamp
    history = MonitoringHistory(
        user_id=sensor.user_id,
        sensor_id=sensor.id,
        location=sensor.location,
        flow_lpm=payload.flow_lpm,
        pressure_bar=payload.pressure_bar,
        leak_detected=payload.leak_detected,
        recorded_at=timestamp,
    )
    usage = WaterUsage(
        user_id=sensor.user_id,
        sensor_id=sensor.id,
        flow_lpm=payload.flow_lpm,
        volume_liters=payload.volume_liters,
        recorded_at=timestamp,
    )
    db.add_all([history, usage])
    if payload.leak_detected:
        db.add(
            LeakAlert(
                user_id=sensor.user_id,
                sensor_id=sensor.id,
                message=f"Leak detected at {sensor.location}.",
                severity="high",
                created_at=timestamp,
            )
        )
    db.commit()
    return {"accepted": True, "sensor_id": sensor.sensor_code, "recorded_at": timestamp}


@router.get("/usage", response_model=list[WaterUsageRead])
def list_usage(
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    rows = db.scalars(
        select(WaterUsage)
        .where(WaterUsage.user_id == user.id)
        .order_by(WaterUsage.recorded_at.desc())
        .offset(offset)
        .limit(limit)
    ).all()
    return [_usage_response(row) for row in rows]


@router.get("/alerts", response_model=list[LeakAlertRead])
def list_alerts(
    active_only: bool = False,
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    query = select(LeakAlert).where(LeakAlert.user_id == user.id)
    if active_only:
        query = query.where(LeakAlert.resolved_at.is_(None))
    rows = db.scalars(query.order_by(LeakAlert.created_at.desc()).limit(limit)).all()
    return [_alert_response(row) for row in rows]


@router.get("/history", response_model=list[HistoryRead])
def list_history(
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    rows = db.scalars(
        select(MonitoringHistory)
        .where(MonitoringHistory.user_id == user.id)
        .order_by(MonitoringHistory.recorded_at.desc())
        .limit(limit)
    ).all()
    return [_history_response(row) for row in rows]


@router.get("/dashboard", response_model=DashboardRead)
def dashboard(db: Session = Depends(get_db), user: User = Depends(current_user)):
    now = utc_now()
    start = datetime.combine(now.date(), time.min, tzinfo=timezone.utc)
    sensors = db.scalars(select(Sensor).where(Sensor.user_id == user.id)).all()
    usage_total = db.scalar(
        select(func.coalesce(func.sum(WaterUsage.volume_liters), 0)).where(
            WaterUsage.user_id == user.id, WaterUsage.recorded_at >= start
        )
    )
    recent = db.scalars(
        select(WaterUsage).where(WaterUsage.user_id == user.id).order_by(WaterUsage.recorded_at.desc()).limit(24)
    ).all()
    latest = db.scalar(
        select(MonitoringHistory)
        .where(MonitoringHistory.user_id == user.id, MonitoringHistory.pressure_bar.is_not(None))
        .order_by(MonitoringHistory.recorded_at.desc())
        .limit(1)
    )
    active_alerts = db.scalar(
        select(func.count(LeakAlert.id)).where(LeakAlert.user_id == user.id, LeakAlert.resolved_at.is_(None))
    )
    return DashboardRead(
        today_usage_liters=float(usage_total or 0),
        current_pressure_bar=latest.pressure_bar if latest else None,
        active_sensors=sum(_sensor_status(sensor, now) == "online" for sensor in sensors),
        total_sensors=len(sensors),
        active_leak_alerts=int(active_alerts or 0),
        recent_usage=[_usage_response(row) for row in reversed(recent)],
    )


@router.post("/alerts/{alert_id}/acknowledge", response_model=LeakAlertRead)
def acknowledge_alert(alert_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    alert = db.scalar(select(LeakAlert).where(LeakAlert.id == alert_id, LeakAlert.user_id == user.id))
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.acknowledged = True
    db.commit()
    db.refresh(alert)
    return _alert_response(alert)


@router.post("/alerts/{alert_id}/resolve", response_model=LeakAlertRead)
def resolve_alert(alert_id: str, db: Session = Depends(get_db), user: User = Depends(current_user)):
    alert = db.scalar(select(LeakAlert).where(LeakAlert.id == alert_id, LeakAlert.user_id == user.id))
    if alert is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    alert.resolved_at = utc_now()
    db.commit()
    db.refresh(alert)
    return _alert_response(alert)
