"""Ranked, non-binding return-load candidate matching."""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models import Shipment, ShipmentStatus, Trip, TripShipment, TripStatus
from app.optimisation.compatibility import VEHICLE_COMMODITIES, as_utc
from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.schemas.trip import BackhaulCandidate, BackhaulResponse
from app.utils.money import paise_to_inr_str


class BackhaulService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.distances = SyntheticDistanceMatrix()

    def candidates(self, trip_id: str) -> BackhaulResponse:
        trip = self.db.scalar(
            select(Trip)
            .options(
                selectinload(Trip.vehicle),
                selectinload(Trip.shipment_links).selectinload(TripShipment.shipment),
            )
            .where(Trip.id == trip_id)
        )
        if trip is None:
            raise NotFoundError(f"Trip {trip_id} not found")
        if trip.status not in {
            TripStatus.PROPOSED.value,
            TripStatus.AWAITING_APPROVAL.value,
            TripStatus.CONFIRMED.value,
            TripStatus.COMPLETED.value,
        }:
            raise ConflictError("Backhaul candidates require a proposed, confirmed or completed trip")
        stop = next(
            (entry for entry in reversed(trip.ordered_stops) if entry["kind"] == "DELIVERY"),
            None,
        )
        if stop is None:
            return BackhaulResponse(
                trip_id=trip.id,
                trip_code=trip.trip_code,
                vehicle_id=trip.vehicle_id,
                destination_name="Unknown",
                remaining_capacity_kg=trip.vehicle.capacity_kg,
                distance_source=self.distances.source,
                candidates=[],
            )
        destination = (stop["lat"], stop["lon"])
        return_point = (trip.vehicle.current_lat, trip.vehicle.current_lon)
        remaining_capacity = trip.vehicle.capacity_kg
        attached = {link.shipment_id for link in trip.shipment_links}
        candidates = self.db.scalars(
            select(Shipment)
            .where(
                Shipment.status == ShipmentStatus.AVAILABLE.value,
                Shipment.id.not_in(attached) if attached else True,
            )
            .order_by(Shipment.reference_code)
        ).all()
        ranked: list[BackhaulCandidate] = []
        for shipment in candidates:
            pickup = (shipment.pickup_lat, shipment.pickup_lon)
            delivery = (shipment.delivery_lat, shipment.delivery_lon)
            added_distance = (
                self.distances.estimate(destination, pickup).distance_km
                + self.distances.estimate(pickup, delivery).distance_km
            )
            destination_to_return = self.distances.estimate(destination, return_point).distance_km
            delivery_to_return = self.distances.estimate(delivery, return_point).distance_km
            failures: list[str] = []
            if self.distances.estimate(destination, pickup).distance_km > 150:
                failures.append("pickup_not_near_trip_destination")
            if delivery_to_return > destination_to_return + 35:
                failures.append("delivery_not_directionally_compatible")
            if shipment.weight_kg > remaining_capacity:
                failures.append("remaining_capacity_exceeded")
            if not trip.vehicle.supports_handling(shipment.handling_type):
                failures.append("handling_not_supported")
            if shipment.commodity not in VEHICLE_COMMODITIES.get(trip.vehicle.vehicle_type, set()):
                failures.append("commodity_not_supported")
            if added_distance > trip.vehicle.max_route_km:
                failures.append("vehicle_route_limit_exceeded")
            detour = max(0.0, added_distance - destination_to_return)
            if shipment.max_detour_km is not None and detour > shipment.max_detour_km:
                failures.append("maximum_detour_exceeded")
            earliest = as_utc(shipment.earliest_pickup_at)
            deadline = as_utc(shipment.latest_delivery_at)
            available_at = as_utc(trip.vehicle.available_from)
            if available_at > as_utc(trip.vehicle.available_until):
                failures.append("vehicle_not_available_at_pickup_window")
            estimated_minutes = added_distance / 35 * 60 + 15
            estimated_pickup = max(earliest, available_at)
            if estimated_pickup + timedelta(minutes=estimated_minutes) > deadline:
                failures.append("delivery_deadline_infeasible")
            incremental_cost = round(
                added_distance * trip.vehicle.cost_per_km_paise
            )
            score = (
                (150 - min(150, self.distances.estimate(destination, pickup).distance_km))
                + max(0.0, 35 - max(0.0, delivery_to_return - destination_to_return))
                - len(failures) * 100
            )
            ranked.append(
                BackhaulCandidate(
                    shipment_id=shipment.id,
                    shipment_reference=shipment.reference_code,
                    commodity=shipment.commodity,
                    weight_kg=shipment.weight_kg,
                    pickup_name=shipment.pickup_name,
                    delivery_name=shipment.delivery_name,
                    added_distance_km=round(added_distance, 3),
                    estimated_added_minutes=round(estimated_minutes, 1),
                    capacity_after_kg=shipment.weight_kg,
                    capacity_utilisation_after_pct=(
                        shipment.weight_kg / trip.vehicle.capacity_kg * 100
                    ),
                    estimated_incremental_cost_paise=incremental_cost,
                    estimated_incremental_cost_inr=paise_to_inr_str(incremental_cost),
                    is_compatible=not failures,
                    failed_constraints=failures,
                    reason=(
                        "Compatible simulated return-load candidate."
                        if not failures else "Not compatible: " + ", ".join(failures).replace("_", " ")
                    ),
                    score=score,
                )
            )
        ranked.sort(key=lambda candidate: (-candidate.score, candidate.shipment_reference))
        return BackhaulResponse(
            trip_id=trip.id,
            trip_code=trip.trip_code,
            vehicle_id=trip.vehicle_id,
            destination_name=stop["location"],
            remaining_capacity_kg=remaining_capacity,
            distance_source=self.distances.source,
            candidates=ranked,
        )
