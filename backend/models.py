from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


def new_id() -> str:
    return str(uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    phone: Mapped[str] = mapped_column(String(40), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    properties: Mapped[list["Property"]] = relationship(back_populates="user", cascade="all, delete-orphan")
    sensors: Mapped[list["Sensor"]] = relationship(back_populates="user", cascade="all, delete-orphan")


class Property(Base):
    __tablename__ = "properties"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    property_name: Mapped[str] = mapped_column(String(120), nullable=False)
    property_type: Mapped[str] = mapped_column(String(40), nullable=False)
    street_address: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(120), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(24), nullable=False)
    floor_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    residents: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    water_source: Mapped[str] = mapped_column(String(80), nullable=False)
    tank_capacity: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    pipe_material: Mapped[str] = mapped_column(String(80), nullable=False)
    has_pump: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    monitored_areas: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    daily_usage_goal: Mapped[float] = mapped_column(Float, default=850, nullable=False)
    minimum_pressure: Mapped[float] = mapped_column(Float, default=1, nullable=False)
    maximum_pressure: Mapped[float] = mapped_column(Float, default=5, nullable=False)
    leak_alerts: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    email_alerts: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False)

    user: Mapped[User] = relationship(back_populates="properties")
    sensors: Mapped[list["Sensor"]] = relationship(back_populates="property")


class Sensor(Base):
    __tablename__ = "sensors"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    property_id: Mapped[str | None] = mapped_column(ForeignKey("properties.id", ondelete="SET NULL"), nullable=True)
    sensor_code: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False)
    token_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="sensors")
    property: Mapped[Property | None] = relationship(back_populates="sensors")
    water_usage: Mapped[list["WaterUsage"]] = relationship(back_populates="sensor", cascade="all, delete-orphan")
    alerts: Mapped[list["LeakAlert"]] = relationship(back_populates="sensor", cascade="all, delete-orphan")
    history: Mapped[list["MonitoringHistory"]] = relationship(back_populates="sensor", cascade="all, delete-orphan")


class WaterUsage(Base):
    __tablename__ = "water_usage"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    sensor_id: Mapped[str] = mapped_column(ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False)
    flow_lpm: Mapped[float] = mapped_column(Float, nullable=False)
    volume_liters: Mapped[float] = mapped_column(Float, default=0, nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)

    sensor: Mapped[Sensor] = relationship(back_populates="water_usage")


class LeakAlert(Base):
    __tablename__ = "leak_alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    sensor_id: Mapped[str] = mapped_column(ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str] = mapped_column(String(20), default="high", nullable=False)
    acknowledged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    resolved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    sensor: Mapped[Sensor] = relationship(back_populates="alerts")


class MonitoringHistory(Base):
    __tablename__ = "monitoring_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    sensor_id: Mapped[str] = mapped_column(ForeignKey("sensors.id", ondelete="CASCADE"), index=True, nullable=False)
    location: Mapped[str] = mapped_column(String(160), nullable=False)
    flow_lpm: Mapped[float] = mapped_column(Float, nullable=False)
    pressure_bar: Mapped[float | None] = mapped_column(Float, nullable=True)
    leak_detected: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)

    sensor: Mapped[Sensor] = relationship(back_populates="history")
