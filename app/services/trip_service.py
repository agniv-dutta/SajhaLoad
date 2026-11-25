"""Trip lifecycle, human approval and disruption recovery."""

from __future__ import annotations

from datetime import timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models import (
    Shipment,
    ShipmentStatus,
    Trip,
    TripAuditEvent,
    TripShipment,
    TripStatus,
    Vehicle,
    VehicleStatus,
)
from app.models.enums import TRIP_STATUS_TRANSITIONS
from app.schemas.optimisation import StopSchema, TripAllocationSchema
from app.schemas.trip import (
    CancellationAuditEntry,
    SimulateCancellationResponse,
    TripActionResponse,
    TripDetail,
)
from app.services.optimisation_service import OptimisationService
from app.utils.money import paise_to_inr_str


class TripService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list(self, *, limit: int, offset: int, status: str | None = None) -> tuple[list[TripDetail], int]:
        stmt = select(Trip)
        if status is not None:
            stmt = stmt.where(Trip.status == status)
        total = int(self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0)
        trips = list(
            self.db.scalars(
                stmt.options(
                    selectinload(Trip.vehicle),
                    selectinload(Trip.shipment_links).selectinload(TripShipment.shipment),
                    selectinload(Trip.cost_allocations),
                )
                .order_by(Trip.created_at.desc())
                .limit(limit)
                .offset(offset)
            ).all()
        )
        return [self._detail(trip) for trip in trips], total

    def get(self, trip_id: str) -> TripDetail:
        trip = self._load(trip_id)
        return self._detail(trip)

    def approve(self, trip_id: str) -> TripActionResponse:
        trip = self._load(trip_id)
        if trip.status not in {TripStatus.PROPOSED.value, TripStatus.AWAITING_APPROVAL.value}:
            raise ConflictError("Only a proposed trip can be approved")
        vehicle = self.db.get(Vehicle, trip.vehicle_id)
        if vehicle is None or vehicle.status != VehicleStatus.AVAILABLE.value:
            raise ConflictError("Vehicle is no longer available")
        active_statuses = [
            TripStatus.PROPOSED.value,
            TripStatus.AWAITING_APPROVAL.value,
            TripStatus.CONFIRMED.value,
        ]
        other_trip = self.db.scalar(
            select(Trip.id).where(
                Trip.id != trip.id,
                Trip.vehicle_id == vehicle.id,
                Trip.status.in_(active_statuses),
            )
        )
        if other_trip:
            raise ConflictError("Vehicle is assigned to another active trip")
        for link in trip.shipment_links:
            if link.shipment.status not in {
                ShipmentStatus.AVAILABLE.value,
                ShipmentStatus.PROPOSED.value,
            }:
                raise ConflictError(f"Shipment {link.shipment.reference_code} is no longer available")
            conflicting = self.db.scalar(
                select(TripShipment.id)
                .join(Trip, Trip.id == TripShipment.trip_id)
                .where(
                    TripShipment.shipment_id == link.shipment_id,
                    Trip.id != trip.id,
                    Trip.status.in_(active_statuses),
                )
            )
            if conflicting:
                raise ConflictError(f"Shipment {link.shipment.reference_code} is assigned to another trip")
        trip.status = TripStatus.CONFIRMED.value
        trip.requires_human_approval = False
        vehicle.status = VehicleStatus.ASSIGNED.value
        for link in trip.shipment_links:
            link.shipment.status = ShipmentStatus.ASSIGNED.value
        self.db.add(TripAuditEvent(trip_id=trip.id, action="APPROVED", actor="demo_operator"))
        self.db.commit()
        return TripActionResponse(trip=self._detail(self._load(trip_id)), message="Trip approved and confirmed.")

    def cancel(self, trip_id: str, reason: str | None = None) -> TripActionResponse:
        trip = self._load(trip_id)
        if TripStatus.CANCELLED.value not in TRIP_STATUS_TRANSITIONS.get(trip.status_enum, set()):
            raise ConflictError(f"Trip in {trip.status} state cannot be cancelled")
        self._cancel_trip(trip, reason=reason, action="CANCELLED")
        self.db.commit()
        return TripActionResponse(
            trip=self._detail(self._load(trip_id)),
            message="Trip cancelled; affected shipments are available for a new plan.",
            audit=self._audit(trip_id),
        )

    def simulate_cancellation(self, trip_id: str, reason: str | None = None) -> SimulateCancellationResponse:
        trip = self._load(trip_id)
        if trip.status not in {
            TripStatus.PROPOSED.value,
            TripStatus.AWAITING_APPROVAL.value,
            TripStatus.CONFIRMED.value,
        }:
            raise ConflictError("Only an active trip can be used for cancellation simulation")
        affected = [link.shipment for link in trip.shipment_links]
        vehicle = self.db.get(Vehicle, trip.vehicle_id)
        if vehicle is None:
            raise NotFoundError("Trip vehicle no longer exists")
        self._cancel_trip(trip, reason=reason or "Simulated transporter cancellation", action="SIMULATED_VEHICLE_CANCELLATION")
        vehicle.status = VehicleStatus.UNAVAILABLE.value
        for shipment in affected:
            shipment.status = ShipmentStatus.AVAILABLE.value
        self.db.commit()
        plan = OptimisationService(self.db).run_from_ids(
            [shipment.id for shipment in affected], exclude_vehicle_ids=[vehicle.id]
        )
        return SimulateCancellationResponse(
            cancelled_trip_id=trip.id,
            cancelled_trip_code=trip.trip_code,
            unavailable_vehicle_id=vehicle.id,
            affected_shipment_ids=[shipment.id for shipment in affected],
            alternative_proposals=plan["assignments"],
            unassigned=plan["unassigned"],
            message="Alternative trips are proposals requiring explicit human approval.",
        )

    def _cancel_trip(self, trip: Trip, *, reason: str | None, action: str) -> None:
        trip.status = TripStatus.CANCELLED.value
        trip.requires_human_approval = False
        for link in trip.shipment_links:
            if link.shipment.status not in {
                ShipmentStatus.DELIVERED.value,
                ShipmentStatus.CANCELLED.value,
            }:
                link.shipment.status = ShipmentStatus.AVAILABLE.value
        vehicle = self.db.get(Vehicle, trip.vehicle_id)
        if vehicle and vehicle.status != VehicleStatus.UNAVAILABLE.value:
            vehicle.status = VehicleStatus.AVAILABLE.value
        self.db.add(
            TripAuditEvent(
                trip_id=trip.id,
                action=action,
                actor="demo_operator",
                reason=reason,
            )
        )

    def _audit(self, trip_id: str) -> list[CancellationAuditEntry]:
        events = self.db.scalars(
            select(TripAuditEvent)
            .where(TripAuditEvent.trip_id == trip_id)
            .order_by(TripAuditEvent.created_at)
        ).all()
        return [
            CancellationAuditEntry(
                at=event.created_at,
                action=event.action,
                actor=event.actor,
                reason=event.reason,
            )
            for event in events
        ]

    def _load(self, trip_id: str) -> Trip:
        trip = self.db.scalar(
            select(Trip)
            .options(
                selectinload(Trip.vehicle),
                selectinload(Trip.shipment_links).selectinload(TripShipment.shipment),
                selectinload(Trip.cost_allocations),
            )
            .where(Trip.id == trip_id)
        )
        if trip is None:
            raise NotFoundError(f"Trip {trip_id} not found")
        return trip

    @staticmethod
    def _detail(trip: Trip) -> TripDetail:
        def utc(value):
            return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)

        allocations = {
            row.shipment_id: row for row in trip.cost_allocations
        }
        shipment_by_id = {link.shipment_id: link.shipment for link in trip.shipment_links}
        allocation_schemas = [
            TripAllocationSchema(
                shipment_id=shipment_id,
                shipment_reference=shipment_by_id[shipment_id].reference_code,
                shipment_weight_kg=allocation.shipment_weight_kg,
                allocated_cost_paise=allocation.allocated_cost_paise,
                allocated_cost_inr=paise_to_inr_str(allocation.allocated_cost_paise),
                allocation_share=allocation.allocation_share,
                explanation=allocation.explanation,
            )
            for shipment_id, allocation in allocations.items()
        ]
        stops = []
        for entry in trip.ordered_stops:
            value = dict(entry)
            shipment_id = value.get("shipment_id")
            if shipment_id in shipment_by_id:
                value["shipment_reference"] = shipment_by_id[shipment_id].reference_code
            stops.append(StopSchema.model_validate(value))
        return TripDetail(
            id=trip.id,
            trip_code=trip.trip_code,
            vehicle_id=trip.vehicle_id,
            vehicle_code=trip.vehicle.vehicle_code,
            optimisation_run_id=trip.optimisation_run_id,
            status=trip.status,
            requires_human_approval=trip.requires_human_approval,
            total_load_kg=trip.total_load_kg,
            capacity_utilisation_pct=trip.capacity_utilisation_pct,
            total_distance_km=trip.total_distance_km,
            estimated_duration_minutes=trip.estimated_duration_minutes,
            estimated_total_cost_paise=trip.estimated_total_cost_paise,
            estimated_total_cost_inr=paise_to_inr_str(trip.estimated_total_cost_paise),
            shipment_ids=list(shipment_by_id),
            ordered_stops=trip.ordered_stops,
            is_synthetic=trip.is_synthetic,
            created_at=utc(trip.created_at),
            updated_at=utc(trip.updated_at),
            stops=stops,
            allocations=allocation_schemas,
        )
