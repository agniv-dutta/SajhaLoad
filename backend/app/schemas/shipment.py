"""Shipment request/response schemas."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import (
    Commodity,
    HandlingType,
    RequesterType,
    ShipmentStatus,
)
from app.utils.money import inr_to_paise

# Approximate demonstration region bounds (single configurable region)
REGION_LAT_MIN = 18.0
REGION_LAT_MAX = 22.0
REGION_LON_MIN = 72.0
REGION_LON_MAX = 78.0


def _validate_lat(lon: float, lat: float) -> None:
    if not -90.0 <= lat <= 90.0:
        raise ValueError("latitude must be between -90 and 90")
    if not -180.0 <= lon <= 180.0:
        raise ValueError("longitude must be between -180 and 180")


class ShipmentBase(BaseModel):
    requester_name: str = Field(min_length=1, max_length=120, examples=["Demo Farmer A"])
    requester_type: RequesterType = RequesterType.FARMER
    commodity: Commodity
    weight_kg: float = Field(gt=0, le=100_000, description="Kilograms")

    pickup_name: str = Field(min_length=1, max_length=120)
    pickup_lat: float
    pickup_lon: float
    delivery_name: str = Field(min_length=1, max_length=120)
    delivery_lat: float
    delivery_lon: float

    earliest_pickup_at: datetime
    latest_delivery_at: datetime

    handling_type: HandlingType = HandlingType.STANDARD
    max_detour_km: Optional[float] = Field(default=None, gt=0)
    max_cost_inr: Optional[str] = Field(
        default=None, description="Optional budget as decimal INR string, e.g. '1500.00'"
    )
    notes: Optional[str] = Field(default=None, max_length=2000)

    @field_validator("pickup_lat", "pickup_lon", "delivery_lat", "delivery_lon")
    @classmethod
    def _coords(cls, v: float, info) -> float:  # type: ignore[no-untyped-def]
        return v

    @field_validator("earliest_pickup_at", "latest_delivery_at")
    @classmethod
    def _utc_timestamp(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("timestamps must include a timezone offset")
        return value.astimezone(timezone.utc)

    @field_validator("max_cost_inr")
    @classmethod
    def _valid_max_cost(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            inr_to_paise(value)
        return value

    @model_validator(mode="after")
    def _validate_geometry_and_window(self) -> "ShipmentBase":
        _validate_lat(self.pickup_lon, self.pickup_lat)
        _validate_lat(self.delivery_lon, self.delivery_lat)
        if self.latest_delivery_at <= self.earliest_pickup_at:
            raise ValueError("latest_delivery_at must be after earliest_pickup_at")
        return self


class ShipmentCreate(ShipmentBase):
    status: ShipmentStatus = ShipmentStatus.AVAILABLE
    is_synthetic: bool = False

    @field_validator("status")
    @classmethod
    def _status(cls, v: ShipmentStatus) -> ShipmentStatus:
        if v not in {ShipmentStatus.DRAFT, ShipmentStatus.AVAILABLE}:
            raise ValueError("new shipments must start as DRAFT or AVAILABLE")
        return v


class ShipmentUpdate(BaseModel):
    """Only eligible fields may be updated; status transitions are validated in the service."""

    requester_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    weight_kg: Optional[float] = Field(default=None, gt=0, le=100_000)
    pickup_name: Optional[str] = None
    pickup_lat: Optional[float] = None
    pickup_lon: Optional[float] = None
    delivery_name: Optional[str] = None
    delivery_lat: Optional[float] = None
    delivery_lon: Optional[float] = None
    earliest_pickup_at: Optional[datetime] = None
    latest_delivery_at: Optional[datetime] = None
    handling_type: Optional[HandlingType] = None
    max_detour_km: Optional[float] = Field(default=None, gt=0)
    max_cost_inr: Optional[str] = None
    status: Optional[ShipmentStatus] = None
    notes: Optional[str] = None

    model_config = ConfigDict(extra="forbid")

    @field_validator("earliest_pickup_at", "latest_delivery_at")
    @classmethod
    def _utc_timestamp(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None:
            if value.tzinfo is None:
                raise ValueError("timestamps must include a timezone offset")
            return value.astimezone(timezone.utc)
        return value

    @field_validator("max_cost_inr")
    @classmethod
    def _valid_max_cost(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            inr_to_paise(value)
        return value

    @model_validator(mode="after")
    def _validate_updates(self) -> "ShipmentUpdate":
        for lat_attr, lon_attr in (("pickup_lat", "pickup_lon"), ("delivery_lat", "delivery_lon")):
            lat = getattr(self, lat_attr)
            lon = getattr(self, lon_attr)
            if lat is not None and lon is not None:
                _validate_lat(lon, lat)
        if (
            self.earliest_pickup_at is not None
            and self.latest_delivery_at is not None
            and self.latest_delivery_at <= self.earliest_pickup_at
        ):
            raise ValueError("latest_delivery_at must be after earliest_pickup_at")
        return self


class ShipmentRead(ShipmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    reference_code: str
    status: ShipmentStatus
    max_cost_paise: Optional[int] = None
    is_synthetic: bool
    created_at: datetime
    updated_at: datetime
    active_trip_id: Optional[str] = None


class ShipmentListFilters(BaseModel):
    status: Optional[ShipmentStatus] = None
    commodity: Optional[Commodity] = None
    requester_type: Optional[RequesterType] = None
    handling_type: Optional[HandlingType] = None
    pickup_area: Optional[str] = Field(
        default=None, description="Case-insensitive substring match on pickup_name"
    )
    is_synthetic: Optional[bool] = None
