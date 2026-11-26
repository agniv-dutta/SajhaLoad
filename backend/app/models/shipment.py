"""Shipment ORM model."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    Commodity,
    HandlingType,
    RequesterType,
    ShipmentStatus,
)

if TYPE_CHECKING:
    from app.models.trip import ShipmentCostAllocation, Trip, TripShipment


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class Shipment(Base):
    __tablename__ = "shipments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    reference_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)

    requester_name: Mapped[str] = mapped_column(String(120), nullable=False)
    requester_type: Mapped[str] = mapped_column(String(32), nullable=False, default=RequesterType.FARMER.value)

    commodity: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)

    pickup_name: Mapped[str] = mapped_column(String(120), nullable=False)
    pickup_lat: Mapped[float] = mapped_column(Float, nullable=False)
    pickup_lon: Mapped[float] = mapped_column(Float, nullable=False)

    delivery_name: Mapped[str] = mapped_column(String(120), nullable=False)
    delivery_lat: Mapped[float] = mapped_column(Float, nullable=False)
    delivery_lon: Mapped[float] = mapped_column(Float, nullable=False)

    earliest_pickup_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    latest_delivery_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    handling_type: Mapped[str] = mapped_column(
        String(32), nullable=False, default=HandlingType.STANDARD.value
    )

    max_detour_km: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    # Money is persisted as integer paise - never float.
    max_cost_paise: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=ShipmentStatus.AVAILABLE.value, index=True
    )
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    trip_links: Mapped[List["TripShipment"]] = relationship(
        back_populates="shipment", cascade="all, delete-orphan"
    )

    @property
    def commodity_enum(self) -> Commodity:
        return Commodity(self.commodity)

    @property
    def handling_type_enum(self) -> HandlingType:
        return HandlingType(self.handling_type)

    @property
    def requester_type_enum(self) -> RequesterType:
        return RequesterType(self.requester_type)

    @property
    def status_enum(self) -> ShipmentStatus:
        return ShipmentStatus(self.status)

    @property
    def active_trip_id(self) -> Optional[str]:
        for link in self.trip_links:
            trip = link.trip
            if trip is not None and trip.is_active:
                return trip.id
        return None
