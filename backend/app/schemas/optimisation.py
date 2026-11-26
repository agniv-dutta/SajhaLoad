"""Optimisation run request/response schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class ObjectiveWeights(BaseModel):
    transport_cost: float = Field(default=1.0, ge=0)
    empty_km: float = Field(default=0.5, ge=0)
    delivery_delay: float = Field(default=0.8, ge=0)
    unserved_shipments: float = Field(default=10.0, ge=0)


class OptimisationRunRequest(BaseModel):
    shipment_scope: str = Field(
        default="AVAILABLE",
        description="AVAILABLE | SELECTED. Use selected_shipment_ids with SELECTED.",
    )
    selected_shipment_ids: Optional[List[str]] = None
    objective_weights: ObjectiveWeights = Field(default_factory=ObjectiveWeights)
    solver_time_limit_seconds: float = Field(default=10.0, gt=0, le=120)
    include_baselines: bool = True
    scenario_seed: Optional[int] = Field(default=None, description="Optional seed label for experiments")

    model_config = ConfigDict(json_schema_extra={
        "example": {
            "shipment_scope": "AVAILABLE",
            "objective_weights": {
                "transport_cost": 1.0,
                "empty_km": 0.5,
                "delivery_delay": 0.8,
                "unserved_shipments": 10.0,
            },
            "solver_time_limit_seconds": 10,
            "include_baselines": True,
        }
    })


class StopSchema(BaseModel):
    seq: int
    kind: str = Field(description="START | PICKUP | DELIVERY | END")
    location: str
    lat: float
    lon: float
    shipment_id: Optional[str] = None
    shipment_reference: Optional[str] = None
    eta: Optional[datetime] = None


class TripAllocationSchema(BaseModel):
    shipment_id: str
    shipment_reference: str
    shipment_weight_kg: float
    allocated_cost_paise: int
    allocated_cost_inr: str
    allocation_share: float
    explanation: str


class TripSummary(BaseModel):
    id: str
    trip_code: str
    vehicle_id: str
    vehicle_code: str
    status: str
    total_load_kg: float
    capacity_utilisation_pct: float
    total_distance_km: float
    estimated_duration_minutes: float
    estimated_total_cost_paise: int
    estimated_total_cost_inr: str
    shipment_count: int
    requires_human_approval: bool
    is_synthetic: bool


class AssignmentResult(BaseModel):
    trip: TripSummary
    stops: List[StopSchema]
    allocations: List[TripAllocationSchema]


class UnassignedShipment(BaseModel):
    shipment_id: str
    shipment_reference: str
    reasons: List[str] = Field(description="Structured machine-readable failure reasons")


class SolverInfo(BaseModel):
    status: str
    execution_time_ms: float
    simplifications: List[str] = Field(default_factory=list)
    note: str = (
        "Heuristic solver output; not guaranteed globally optimal. "
        "All values are simulated estimates."
    )


class OptimisationMetrics(BaseModel):
    total_cost_paise: int
    total_cost_inr: str
    cost_per_kg_paise: Optional[int]
    total_route_km: float
    empty_km: float
    vehicle_utilisation_pct: float
    fulfilment_rate_pct: float
    trip_count: int
    avg_delivery_delay_minutes: float
    unassigned_count: int
    total_shipments: int


class OptimisationRunRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    run_code: str
    status: str
    shipment_scope: str
    objective_weights: Dict[str, Any]
    solver_config: Dict[str, Any]
    distance_source: str
    solver_status: Optional[str]
    execution_time_ms: Optional[float]
    metrics: Dict[str, Any]
    unassigned: List[Dict[str, Any]]
    input_shipment_ids: List[str]
    input_vehicle_ids: List[str]
    cost_assumptions: Dict[str, Any]
    baselines: Dict[str, Any] = Field(default_factory=dict)
    is_synthetic: bool
    created_at: datetime
    assignments: List[AssignmentResult] = Field(default_factory=list)


class BaselineMethodResult(BaseModel):
    method: str
    label: str
    metrics: OptimisationMetrics
    raw: Dict[str, Any]


class ComparisonRead(BaseModel):
    run_id: str
    run_code: str
    methods: List[BaselineMethodResult]
    improvement_vs_baselines: Dict[str, Dict[str, Optional[float]]]
    metric_definitions: Dict[str, str]
    disclaimer: str
