"""Demo seeding schemas."""

from __future__ import annotations

from typing import Dict, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator


class SeedRequest(BaseModel):
    reset: bool = Field(
        default=False,
        description="When true, deletes existing synthetic data first (destructive; "
        "guarded by ALLOW_DESTRUCTIVE_SEED and environment checks).",
    )
    seed: int = Field(default=42, ge=0, le=2**31 - 1)
    shipment_count: int = Field(default=300, ge=1, le=5000)
    vehicle_count: int = Field(default=30, ge=1, le=500)
    location_count: int = Field(default=50, ge=5, le=500)
    unavailable_vehicle_count: int = Field(default=3, ge=0)

    @model_validator(mode="after")
    def _validate_unavailable_count(self) -> "SeedRequest":
        if self.unavailable_vehicle_count > self.vehicle_count:
            raise ValueError("unavailable_vehicle_count cannot exceed vehicle_count")
        return self


class SeedResponse(BaseModel):
    seeded: bool
    seed: int
    region_label: str
    counts: Dict[str, int]
    synthetic_data_notice: str = (
        "All records are SYNTHETIC demo data generated from a fixed random seed. "
        "They do not represent real farmers, transporters, markets or prices."
    )
    message: str


class DemoSummary(BaseModel):
    shipments: int
    vehicles: int
    trips: int
    optimisation_runs: int
    available_shipments: int
    available_vehicles: int
    seed: Optional[int] = None
    region_label: str
    is_synthetic: bool = True
    synthetic_data_notice: str = (
        "All operational data in this demo is synthetic and simulated."
    )
