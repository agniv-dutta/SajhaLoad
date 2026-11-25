"""Vehicle ORM model."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import VehicleStatus, VehicleType
from app.models.shipment import new_uuid


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Vehicle(Base):
    __tablename__ = "vehicles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    vehicle_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)

    operator_name: Mapped[str] = mapped_column(String(120), nullable=False)
    vehicle_type: Mapped[str] = mapped_column(String(32), nullable=False, default=VehicleType.MINI_TRUCK.value)

    capacity_kg: Mapped[float] = mapped_column(Float, nullable=False)

    # Money persisted as integer paise.
    cost_per_km_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    fixed_trip_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    current_lat: Mapped[float] = mapped_column(Float, nullable=False)
    current_lon: Mapped[float] = mapped_column(Float, nullable=False)

    available_from: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    available_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    max_route_km: Mapped[float] = mapped_column(Float, nullable=False, default=500.0)

    # JSON list of supported HandlingType values, e.g. ["STANDARD", "PERISHABLE"]
    supported_handling_types: Mapped[str] = mapped_column(
        String(512), nullable=False, default='["STANDARD"]'
    )

    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=VehicleStatus.AVAILABLE.value, index=True
    )
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    trips: Mapped[List["Trip"]] = relationship(back_populates="vehicle")  # noqa: F821

    @property
    def vehicle_type_enum(self) -> VehicleType:
        return VehicleType(self.vehicle_type)

    @property
    def status_enum(self) -> VehicleStatus:
        return VehicleStatus(self.status)

    def supports_handling(self, handling_type: str) -> bool:
        import json

        try:
            supported = json.loads(self.supported_handling_types)
        except (TypeError, ValueError):
            supported = ["STANDARD"]
        return handling_type in supported
