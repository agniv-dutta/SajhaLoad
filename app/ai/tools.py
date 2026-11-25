"""Strict, allowlisted assistant tool argument schemas."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.optimisation import OptimisationRunRequest
from app.schemas.shipment import ShipmentCreate


class StrictArgs(BaseModel):
    model_config = ConfigDict(extra="forbid")


class EmptyArgs(StrictArgs):
    pass


class ShipmentIdArgs(StrictArgs):
    shipment_id: str = Field(min_length=1, max_length=36)


class TripIdArgs(StrictArgs):
    trip_id: str = Field(min_length=1, max_length=36)


class CreateDraftArgs(ShipmentCreate):
    status: str = "DRAFT"
    is_synthetic: bool = False


class CancellationArgs(TripIdArgs):
    reason: str | None = Field(default=None, max_length=500)


class CostExplanationArgs(TripIdArgs):
    pass


ALLOWED_TOOL_NAMES = {
    "create_shipment_draft",
    "list_available_vehicles",
    "find_compatible_shipments",
    "run_optimisation",
    "get_trip_details",
    "find_backhaul_candidates",
    "simulate_vehicle_cancellation",
    "explain_cost_allocation",
}

TOOL_ARGUMENT_SCHEMAS: dict[str, type[BaseModel]] = {
    "create_shipment_draft": CreateDraftArgs,
    "list_available_vehicles": EmptyArgs,
    "find_compatible_shipments": ShipmentIdArgs,
    "run_optimisation": OptimisationRunRequest,
    "get_trip_details": TripIdArgs,
    "find_backhaul_candidates": TripIdArgs,
    "simulate_vehicle_cancellation": CancellationArgs,
    "explain_cost_allocation": CostExplanationArgs,
}
