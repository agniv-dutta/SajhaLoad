"""Synthetic named locations used by the local demo dataset."""

from datetime import datetime

from sqlalchemy import JSON, Boolean, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.shipment import new_uuid


class DemoLocation(Base):
    __tablename__ = "demo_locations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    region_label: Mapped[str] = mapped_column(String(120), nullable=False)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)


class DemoSeedRecord(Base):
    __tablename__ = "demo_seed_records"

    id: Mapped[str] = mapped_column(String(16), primary_key=True, default="latest")
    seed: Mapped[int] = mapped_column(Integer, nullable=False)
    region_label: Mapped[str] = mapped_column(String(120), nullable=False)
    counts: Mapped[dict[str, int]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
