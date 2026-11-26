"""Vehicle request/response schemas."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import HandlingType, VehicleStatus, VehicleType
from app.utils.money import inr_to_paise


class VehicleBase(BaseModel):
    operator_name: str = Field(min_length=1, max_length=120, examples=["Demo Transporter 01"])
    vehicle_type: VehicleType = VehicleType.MINI_TRUCK
    capacity_kg: float = Field(gt=0, le=100_000, description="Payload capacity in kilograms")

    cost_per_km_inr: str = Field(default="0.00", description="Decimal INR string per km")
    fixed_trip_cost_inr: str = Field(default="0.00", description="Decimal INR string per trip")

    current_lat: float
    current_lon: float

    available_from: datetime
    available_until: datetime

    max_route_km: float = Field(gt=0, default=500.0, description="Maximum route length in kilometres")
    supported_handling_types: List[HandlingType] = Field(default_factory=lambda: [HandlingType.STANDARD])

    @model_validator(mode="after")
    def _validate_vehicle(self) -> "VehicleBase":
        if not -90.0 <= self.current_lat <= 90.0:
            raise ValueError("current_lat must be between -90 and 90")
        if not -180.0 <= self.current_lon <= 180.0:
            raise ValueError("current_lon must be between -180 and 180")
        if self.available_until <= self.available_from:
            raise ValueError("available_until must be after available_from")
        if not self.supported_handling_types:
            raise ValueError("vehicle must support at least one handling type")
        inr_to_paise(self.cost_per_km_inr)
        inr_to_paise(self.fixed_trip_cost_inr)
        return self

    @field_validator("available_from", "available_until")
    @classmethod
    def _utc_timestamp(cls, value: datetime) -> datetime:
        if value.tzinfo is None:
            raise ValueError("timestamps must include a timezone offset")
        return value.astimezone(timezone.utc)


class VehicleCreate(VehicleBase):
    status: VehicleStatus = VehicleStatus.AVAILABLE
    is_synthetic: bool = False

    @field_validator("status")
    @classmethod
    def _status(cls, v: VehicleStatus) -> VehicleStatus:
        if v not in {VehicleStatus.AVAILABLE, VehicleStatus.UNAVAILABLE}:
            raise ValueError("new vehicles must start as AVAILABLE or UNAVAILABLE")
        return v


class VehicleUpdate(BaseModel):
    operator_name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    capacity_kg: Optional[float] = Field(default=None, gt=0, le=100_000)
    cost_per_km_inr: Optional[str] = None
    fixed_trip_cost_inr: Optional[str] = None
    current_lat: Optional[float] = None
    current_lon: Optional[float] = None
    available_from: Optional[datetime] = None
    available_until: Optional[datetime] = None
    max_route_km: Optional[float] = Field(default=None, gt=0)
    supported_handling_types: Optional[List[HandlingType]] = None
    status: Optional[VehicleStatus] = None

    model_config = ConfigDict(extra="forbid")

    @field_validator("available_from", "available_until")
    @classmethod
    def _utc_timestamp(cls, value: Optional[datetime]) -> Optional[datetime]:
        if value is not None:
            if value.tzinfo is None:
                raise ValueError("timestamps must include a timezone offset")
            return value.astimezone(timezone.utc)
        return value

    @field_validator("cost_per_km_inr", "fixed_trip_cost_inr")
    @classmethod
    def _valid_money(cls, value: Optional[str]) -> Optional[str]:
        if value is not None:
            inr_to_paise(value)
        return value


class VehicleRead(VehicleBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    vehicle_code: str
    status: VehicleStatus
    is_synthetic: bool
    cost_per_km_paise: int
    fixed_trip_cost_paise: int
    created_at: datetime
    updated_at: datetime
    active_trip_id: Optional[str] = None


class VehicleListFilters(BaseModel):
    status: Optional[VehicleStatus] = None
    vehicle_type: Optional[VehicleType] = None
    handling_type: Optional[HandlingType] = None
    is_synthetic: Optional[bool] = None
