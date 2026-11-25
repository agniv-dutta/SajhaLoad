"""Trip, trip stop, optimisation run and cost allocation models."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import TYPE_CHECKING, Any, Dict, List, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import OptimisationRunStatus, TripStatus
from app.models.shipment import new_uuid

if TYPE_CHECKING:
    from app.models.shipment import Shipment
    from app.models.vehicle import Vehicle


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class OptimisationRun(Base):
    __tablename__ = "optimisation_runs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    run_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)

    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=OptimisationRunStatus.RUNNING.value
    )
    shipment_scope: Mapped[str] = mapped_column(String(32), nullable=False, default="AVAILABLE")
    selected_shipment_ids: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    objective_weights: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    solver_config: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    distance_source: Mapped[str] = mapped_column(String(32), nullable=False, default="SYNTHETIC")

    solver_status: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    execution_time_ms: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    metrics: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    unassigned: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    baselines: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)

    input_shipment_ids: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    input_vehicle_ids: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)

    cost_assumptions: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    trips: Mapped[List["Trip"]] = relationship(back_populates="optimisation_run")


class Trip(Base):
    __tablename__ = "trips"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    trip_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)

    vehicle_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("vehicles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    optimisation_run_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("optimisation_runs.id", ondelete="SET NULL"), index=True
    )

    # Ordered stops as structured JSON: [{seq, kind, location, lat, lon, shipment_id, eta}]
    ordered_stops: Mapped[List[Dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)

    total_load_kg: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    capacity_utilisation_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_distance_km: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    estimated_duration_minutes: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    estimated_total_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=TripStatus.PROPOSED.value, index=True
    )
    requires_human_approval: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_synthetic: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    vehicle: Mapped["Vehicle"] = relationship(back_populates="trips")
    optimisation_run: Mapped[Optional["OptimisationRun"]] = relationship(back_populates="trips")
    shipment_links: Mapped[List["TripShipment"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )
    cost_allocations: Mapped[List["ShipmentCostAllocation"]] = relationship(
        back_populates="trip", cascade="all, delete-orphan"
    )

    @property
    def status_enum(self) -> TripStatus:
        return TripStatus(self.status)

    @property
    def is_active(self) -> bool:
        return self.status in {
            TripStatus.PROPOSED.value,
            TripStatus.AWAITING_APPROVAL.value,
            TripStatus.CONFIRMED.value,
        }

    @property
    def shipment_ids(self) -> List[str]:
        return [link.shipment_id for link in self.shipment_links]


class TripShipment(Base):
    __tablename__ = "trip_shipments"
    __table_args__ = (UniqueConstraint("trip_id", "shipment_id", name="uq_trip_shipment"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    trip_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("trips.id", ondelete="CASCADE"), index=True, nullable=False
    )
    shipment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("shipments.id", ondelete="CASCADE"), index=True, nullable=False
    )
    pickup_seq: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    delivery_seq: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    trip: Mapped["Trip"] = relationship(back_populates="shipment_links")
    shipment: Mapped["Shipment"] = relationship(back_populates="trip_links")


class ShipmentCostAllocation(Base):
    __tablename__ = "shipment_cost_allocations"
    __table_args__ = (UniqueConstraint("trip_id", "shipment_id", name="uq_trip_allocation"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    trip_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("trips.id", ondelete="CASCADE"), index=True, nullable=False
    )
    shipment_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("shipments.id", ondelete="CASCADE"), index=True, nullable=False
    )

    # Trip-level breakdown (identical for every allocation row of the trip)
    base_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    distance_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    handling_surcharge_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    trip_total_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    shipment_weight_kg: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    total_trip_weight_kg: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    allocation_share: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    allocated_cost_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    allocation_method: Mapped[str] = mapped_column(
        String(64), nullable=False, default="PROPORTIONAL_BY_WEIGHT"
    )
    allocation_version: Mapped[str] = mapped_column(String(16), nullable=False, default="v1")
    explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)

    trip: Mapped["Trip"] = relationship(back_populates="cost_allocations")

    @property
    def explanation_json(self) -> Dict[str, Any]:
        try:
            return json.loads(self.explanation)
        except (TypeError, ValueError):
            return {"text": self.explanation}


class AssistantToolCall(Base):
    """Audit record for every assistant tool invocation."""

    __tablename__ = "assistant_tool_calls"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    tool_name: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    validated_arguments: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="SUCCEEDED")
    result_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class TripAuditEvent(Base):
    """Append-only audit events for trip approvals, cancellations and disruptions."""

    __tablename__ = "trip_audit_events"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    trip_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("trips.id", ondelete="CASCADE"), index=True, nullable=False
    )
    action: Mapped[str] = mapped_column(String(64), nullable=False)
    actor: Mapped[str] = mapped_column(String(64), nullable=False, default="demo_operator")
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
