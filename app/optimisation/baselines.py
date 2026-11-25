"""Deterministic single-shipment allocation baselines."""

from __future__ import annotations

import time
from datetime import datetime, timedelta
from typing import Any, Sequence

from app.models import Shipment, Vehicle
from app.optimisation.compatibility import as_utc, check_shipment_vehicle
from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.utils.money import compute_trip_costs


def run_baseline(
    method: str,
    shipments: Sequence[Shipment],
    vehicles: Sequence[Vehicle],
    distances: SyntheticDistanceMatrix,
) -> dict[str, Any]:
    """Run an independent-trip baseline using identical feasibility and pricing assumptions."""
    started = time.perf_counter()
    trips: list[dict[str, Any]] = []
    unassigned: list[dict[str, Any]] = []
    total_cost = 0
    total_distance = 0.0
    total_empty = 0.0
    total_load = 0.0
    total_capacity = 0.0
    selected_count = 0
    vehicle_states = {
        vehicle.id: {
            "location": (vehicle.current_lat, vehicle.current_lon),
            "available_from": as_utc(vehicle.available_from),
        }
        for vehicle in vehicles
    }
    ordered_shipments = sorted(
        shipments,
        key=lambda item: (as_utc(item.earliest_pickup_at), item.reference_code),
    )
    for shipment in ordered_shipments:
        possible: list[tuple[float, Vehicle, float, float, datetime]] = []
        failures: set[str] = set()
        for vehicle in vehicles:
            state = vehicle_states[vehicle.id]
            result = check_shipment_vehicle(
                shipment,
                vehicle,
                distances,
                current_location=state["location"],
                available_from=state["available_from"],
            )
            if result.is_compatible:
                to_pickup = distances.estimate(
                    state["location"],
                    (shipment.pickup_lat, shipment.pickup_lon),
                ).distance_km
                _, _, _, cost = compute_trip_costs(
                    fixed_trip_cost_paise=vehicle.fixed_trip_cost_paise,
                    cost_per_km_paise=vehicle.cost_per_km_paise,
                    distance_km=result.distance_km,
                )
                score = to_pickup if method == "greedy_nearest" else cost
                pickup_travel = distances.estimate(
                    state["location"],
                    (shipment.pickup_lat, shipment.pickup_lon),
                ).duration_minutes
                service_start = max(
                    state["available_from"],
                    as_utc(shipment.earliest_pickup_at)
                    - timedelta(minutes=pickup_travel),
                )
                finish_at = service_start + timedelta(minutes=result.duration_minutes)
                possible.append((score, vehicle, result.distance_km, to_pickup, finish_at))
            else:
                failures.update(result.failed_constraints)
        if not possible:
            unassigned.append({
                "shipment_id": shipment.id,
                "shipment_reference": shipment.reference_code,
                "reasons": sorted(failures) or ["no_feasible_vehicle"],
            })
            continue
        _, vehicle, distance_km, empty_km, finish_at = min(
            possible, key=lambda item: (item[0], item[1].vehicle_code)
        )
        vehicle_states[vehicle.id] = {
            "location": (shipment.delivery_lat, shipment.delivery_lon),
            "available_from": finish_at,
        }
        base, distance_cost, surcharge, cost = compute_trip_costs(
            fixed_trip_cost_paise=vehicle.fixed_trip_cost_paise,
            cost_per_km_paise=vehicle.cost_per_km_paise,
            distance_km=distance_km,
        )
        total_cost += cost
        total_distance += distance_km
        total_empty += empty_km
        total_load += shipment.weight_kg
        total_capacity += vehicle.capacity_kg
        selected_count += 1
        trips.append({
            "shipment_id": shipment.id,
            "vehicle_id": vehicle.id,
            "distance_km": distance_km,
            "empty_km": empty_km,
            "cost_breakdown_paise": {
                "base": base,
                "distance": distance_cost,
                "surcharge": surcharge,
                "total": cost,
            },
        })
    count = len(shipments)
    metrics = {
        "total_cost_paise": total_cost,
        "cost_per_kg_paise": round(total_cost / total_load) if total_load else None,
        "total_route_km": round(total_distance, 3),
        "empty_km": round(total_empty, 3),
        "vehicle_utilisation_pct": round(total_load / total_capacity * 100, 2) if total_capacity else 0.0,
        "fulfilment_rate_pct": round(selected_count / count * 100, 2) if count else 0.0,
        "trip_count": len(trips),
        "avg_delivery_delay_minutes": 0.0,
        "unassigned_count": len(unassigned),
        "total_shipments": count,
    }
    return {
        "method": method,
        "trips": trips,
        "unassigned": unassigned,
        "metrics": metrics,
        "execution_time_ms": (time.perf_counter() - started) * 1000,
    }
