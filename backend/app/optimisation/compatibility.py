"""Deterministic shipment and vehicle compatibility checks."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone

from app.models import Shipment, Vehicle
from app.optimisation.distance_matrix import SyntheticDistanceMatrix

VEHICLE_COMMODITIES = {
    "MINI_TRUCK": {"ONIONS", "TOMATOES", "POTATOES", "GRAINS", "SPICES"},
    "PICKUP": {"ONIONS", "TOMATOES", "POTATOES", "SPICES"},
    "TEMPO": {"ONIONS", "TOMATOES", "POTATOES", "SPICES"},
    "TRACTOR_TROLLEY": {"ONIONS", "POTATOES", "GRAINS", "SPICES"},
}


def as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


@dataclass
class CompatibilityResult:
    is_compatible: bool
    failed_constraints: list[str] = field(default_factory=list)
    reasons: list[str] = field(default_factory=list)
    distance_km: float = 0.0
    duration_minutes: float = 0.0


def check_shipment_vehicle(
    shipment: Shipment,
    vehicle: Vehicle,
    distances: SyntheticDistanceMatrix,
    *,
    current_location: tuple[float, float] | None = None,
    available_from: datetime | None = None,
) -> CompatibilityResult:
    failures: list[str] = []
    start = current_location or (vehicle.current_lat, vehicle.current_lon)
    pickup = (shipment.pickup_lat, shipment.pickup_lon)
    delivery = (shipment.delivery_lat, shipment.delivery_lon)
    to_pickup = distances.estimate(start, pickup)
    pickup_delivery = distances.estimate(pickup, delivery)
    route_km = to_pickup.distance_km + pickup_delivery.distance_km
    duration = to_pickup.duration_minutes + pickup_delivery.duration_minutes + 15
    if shipment.weight_kg > vehicle.capacity_kg:
        failures.append("capacity_exceeded")
    if not vehicle.supports_handling(shipment.handling_type):
        failures.append("handling_not_supported")
    if shipment.commodity not in VEHICLE_COMMODITIES.get(vehicle.vehicle_type, set()):
        failures.append("commodity_not_supported")
    if route_km > vehicle.max_route_km:
        failures.append("route_limit_exceeded")
    pickup_at = as_utc(shipment.earliest_pickup_at)
    deadline = as_utc(shipment.latest_delivery_at)
    available_from = as_utc(vehicle.available_from)
    available_until = as_utc(vehicle.available_until)
    pickup_travel = timedelta(minutes=to_pickup.duration_minutes)
    delivery_travel_and_service = timedelta(minutes=pickup_delivery.duration_minutes + 15)
    estimated_departure = max(available_from, pickup_at - pickup_travel)
    estimated_pickup = estimated_departure + pickup_travel
    estimated_delivery = estimated_pickup + delivery_travel_and_service
    if available_until < estimated_departure or available_until < estimated_delivery:
        failures.append("vehicle_unavailable_before_delivery")
    if estimated_delivery > deadline:
        failures.append("delivery_deadline_infeasible")
    return CompatibilityResult(
        is_compatible=not failures,
        failed_constraints=failures,
        reasons=[failure.replace("_", " ") for failure in failures],
        distance_km=route_km,
        duration_minutes=duration,
    )
