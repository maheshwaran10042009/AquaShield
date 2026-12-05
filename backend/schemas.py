from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(min_length=5, max_length=40)
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=5, max_length=40)


class UserRead(BaseModel):
    id: str
    full_name: str
    email: EmailStr
    phone: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TokenRead(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserRead


class PropertyWrite(BaseModel):
    property_name: str = Field(min_length=2, max_length=120)
    property_type: str = Field(min_length=2, max_length=40)
    street_address: str = Field(min_length=3, max_length=255)
    city: str = Field(min_length=2, max_length=120)
    postal_code: str = Field(min_length=2, max_length=24)
    floor_count: int = Field(ge=1, le=100)
    residents: int = Field(ge=1, le=1000)
    water_source: str = Field(min_length=2, max_length=80)
    tank_capacity: float = Field(ge=0, le=10_000_000)
    pipe_material: str = Field(min_length=2, max_length=80)
    has_pump: bool
    monitored_areas: list[str] = Field(min_length=1, max_length=40)
    daily_usage_goal: float = Field(gt=0, le=10_000_000)
    minimum_pressure: float = Field(ge=0, le=1000)
    maximum_pressure: float = Field(gt=0, le=1000)
    leak_alerts: bool
    email_alerts: bool

    @model_validator(mode="after")
    def valid_pressure_range(self):
        if self.minimum_pressure >= self.maximum_pressure:
            raise ValueError("Minimum pressure must be less than maximum pressure.")
        return self


class PropertyRead(PropertyWrite):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SensorCreate(BaseModel):
    sensor_code: str = Field(min_length=2, max_length=80, pattern=r"^[A-Za-z0-9._-]+$")
    name: str = Field(min_length=2, max_length=120)
    location: str = Field(min_length=2, max_length=160)


class SensorRead(BaseModel):
    id: str
    sensor_code: str
    name: str
    location: str
    status: str
    flow_lpm: float | None = None
    pressure_bar: float | None = None
    leak_detected: bool = False
    last_seen_at: datetime | None = None
    created_at: datetime
    ingest_token: str | None = None


class TelemetryCreate(BaseModel):
    sensor_id: str = Field(min_length=2, max_length=80)
    location: str = Field(min_length=2, max_length=160)
    flow_lpm: float = Field(ge=0, le=100_000)
    pressure_bar: float | None = Field(default=None, ge=0, le=1000)
    volume_liters: float = Field(default=0, ge=0, le=10_000_000)
    leak_detected: bool = False
    timestamp: datetime | None = None


class WaterUsageRead(BaseModel):
    id: str
    sensor_id: str
    sensor_name: str
    location: str
    flow_lpm: float
    volume_liters: float
    recorded_at: datetime


class LeakAlertRead(BaseModel):
    id: str
    sensor_id: str
    sensor_name: str
    location: str
    message: str
    severity: str
    acknowledged: bool
    created_at: datetime
    resolved_at: datetime | None


class HistoryRead(BaseModel):
    id: str
    sensor_id: str
    sensor_name: str
    location: str
    flow_lpm: float
    pressure_bar: float | None
    leak_detected: bool
    recorded_at: datetime


class DashboardRead(BaseModel):
    today_usage_liters: float
    current_pressure_bar: float | None
    active_sensors: int
    total_sensors: int
    active_leak_alerts: int
    recent_usage: list[WaterUsageRead]
