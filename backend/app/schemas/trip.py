"""Trip and backhaul schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.optimisation import StopSchema, TripAllocationSchema


class TripRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    trip_code: str
    vehicle_id: str
    vehicle_code: Optional[str] = None
    optimisation_run_id: Optional[str]
    status: str
    requires_human_approval: bool
    total_load_kg: float
    capacity_utilisation_pct: float
    total_distance_km: float
    estimated_duration_minutes: float
    estimated_total_cost_paise: int
    estimated_total_cost_inr: str
    shipment_ids: List[str]
    ordered_stops: List[Dict[str, Any]]
    is_synthetic: bool
    created_at: datetime
    updated_at: datetime


class TripDetail(TripRead):
    stops: List[StopSchema] = Field(default_factory=list)
    allocations: List[TripAllocationSchema] = Field(default_factory=list)


class CancellationAuditEntry(BaseModel):
    at: datetime
    action: str
    actor: str
    reason: Optional[str] = None


class TripActionResponse(BaseModel):
    trip: TripDetail
    message: str
    audit: List[CancellationAuditEntry] = Field(default_factory=list)


class TripActionRequest(BaseModel):
    reason: Optional[str] = Field(default=None, max_length=500)


class BackhaulCandidate(BaseModel):
    shipment_id: str
    shipment_reference: str
    commodity: str
    weight_kg: float
    pickup_name: str
    delivery_name: str
    added_distance_km: float
    estimated_added_minutes: float
    capacity_after_kg: float
    capacity_utilisation_after_pct: float
    estimated_incremental_cost_paise: int
    estimated_incremental_cost_inr: str
    is_compatible: bool
    failed_constraints: List[str] = Field(default_factory=list)
    reason: str
    score: float = Field(description="Higher is better; ranking only, not a price")


class BackhaulResponse(BaseModel):
    trip_id: str
    trip_code: str
    vehicle_id: str
    destination_name: str
    remaining_capacity_kg: float
    distance_source: str
    candidates: List[BackhaulCandidate]
    disclaimer: str = (
        "Simulated candidates. Nothing is attached to the trip automatically; "
        "explicit human approval and a fresh feasibility check are required."
    )


class SimulateCancellationResponse(BaseModel):
    cancelled_trip_id: str
    cancelled_trip_code: str
    unavailable_vehicle_id: str
    affected_shipment_ids: List[str]
    alternative_proposals: List[TripDetail]
    unassigned: List[Dict[str, Any]]
    requires_approval: bool = True
    message: str
