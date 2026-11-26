"""Pickup-and-delivery routing using Google OR-Tools."""

from __future__ import annotations

import math
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Sequence

from ortools.constraint_solver import pywrapcp, routing_enums_pb2

from app.models import Shipment, Vehicle
from app.optimisation.compatibility import (
    VEHICLE_COMMODITIES,
    as_utc,
    check_shipment_vehicle,
)
from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.schemas.optimisation import ObjectiveWeights

TIME_WINDOW_BUFFER_MINUTES = 24 * 60


class VehicleRoutingOptimizer:
    def __init__(self, distances: SyntheticDistanceMatrix | None = None) -> None:
        self.distances = distances or SyntheticDistanceMatrix()

    def solve(
        self,
        shipments: Sequence[Shipment],
        vehicles: Sequence[Vehicle],
        *,
        time_limit_seconds: float,
        objective_weights: ObjectiveWeights,
    ) -> dict[str, Any]:
        started = time.perf_counter()
        if not shipments or not vehicles:
            return {
                "status": "NO_SOLUTION",
                "execution_time_ms": (time.perf_counter() - started) * 1000,
                "trips": [],
                "unassigned": [
                    self._unassigned(shipment, ["no_available_vehicles"])
                    for shipment in shipments
                ],
            }

        candidates: dict[str, list[str]] = {}
        failures: dict[str, set[str]] = {}
        for shipment in shipments:
            feasible = []
            all_failures: set[str] = set()
            for vehicle in vehicles:
                check = check_shipment_vehicle(shipment, vehicle, self.distances)
                if check.is_compatible:
                    feasible.append(vehicle.id)
                all_failures.update(check.failed_constraints)
            candidates[shipment.id] = feasible
            failures[shipment.id] = all_failures

        base_time = min(
            [as_utc(vehicle.available_from) for vehicle in vehicles]
            + [as_utc(shipment.earliest_pickup_at) for shipment in shipments]
        )
        starts = [(vehicle.current_lat, vehicle.current_lon) for vehicle in vehicles]
        pickups = [(shipment.pickup_lat, shipment.pickup_lon) for shipment in shipments]
        deliveries = [(shipment.delivery_lat, shipment.delivery_lon) for shipment in shipments]
        ends = starts
        coordinates = starts + pickups + deliveries + ends
        vehicle_count = len(vehicles)
        shipment_count = len(shipments)
        start_nodes = list(range(vehicle_count))
        end_nodes = list(range(vehicle_count + 2 * shipment_count, 2 * vehicle_count + 2 * shipment_count))
        manager = pywrapcp.RoutingIndexManager(
            len(coordinates), vehicle_count, start_nodes, end_nodes
        )
        routing = pywrapcp.RoutingModel(manager)
        matrix = self.distances.build(coordinates)

        def distance_callback(from_index: int, to_index: int) -> int:
            if routing.IsEnd(to_index):
                return 0
            source_node = manager.IndexToNode(from_index)
            destination_node = manager.IndexToNode(to_index)
            return int(round(matrix[source_node][destination_node].distance_km * 1000))

        distance_callback_index = routing.RegisterTransitCallback(distance_callback)

        def travel_minutes(from_index: int, to_index: int) -> int:
            if routing.IsEnd(to_index):
                return 0
            source_node = manager.IndexToNode(from_index)
            destination_node = manager.IndexToNode(to_index)
            service_minutes = 0
            if vehicle_count <= source_node < vehicle_count + shipment_count:
                service_minutes = 10
            elif vehicle_count + shipment_count <= source_node < vehicle_count + 2 * shipment_count:
                service_minutes = 5
            return int(math.ceil(matrix[source_node][destination_node].duration_minutes)) + service_minutes

        time_callback_index = routing.RegisterTransitCallback(travel_minutes)

        cost_weight = max(0.0, objective_weights.transport_cost)
        empty_weight = max(0.0, objective_weights.empty_km)
        for vehicle_index, vehicle in enumerate(vehicles):
            per_km_paise = vehicle.cost_per_km_paise

            def cost_callback(from_index: int, to_index: int, rate: int = per_km_paise) -> int:
                meters = distance_callback(from_index, to_index)
                paise = meters * rate / 1000
                return int(round(paise * (cost_weight + empty_weight * 0.01)))

            evaluator = routing.RegisterTransitCallback(cost_callback)
            routing.SetArcCostEvaluatorOfVehicle(evaluator, vehicle_index)
            fixed_cost = int(round(vehicle.fixed_trip_cost_paise * cost_weight))
            routing.SetFixedCostOfVehicle(fixed_cost, vehicle_index)

        demands = [0] * len(coordinates)
        for index, shipment in enumerate(shipments):
            pickup_node = vehicle_count + index
            delivery_node = vehicle_count + shipment_count + index
            demand_units = int(math.ceil(shipment.weight_kg * 100))
            demands[pickup_node] = demand_units
            demands[delivery_node] = -demand_units

        def demand_callback(index: int) -> int:
            return demands[manager.IndexToNode(index)]

        demand_callback_index = routing.RegisterUnaryTransitCallback(demand_callback)
        capacities = [int(math.floor(vehicle.capacity_kg * 100)) for vehicle in vehicles]
        routing.AddDimensionWithVehicleCapacity(
            demand_callback_index, 0, capacities, True, "Capacity"
        )
        routing.AddDimension(
            distance_callback_index,
            0,
            max(int(math.ceil(vehicle.max_route_km * 1000)) for vehicle in vehicles),
            True,
            "Distance",
        )
        routing.AddDimension(
            time_callback_index,
            TIME_WINDOW_BUFFER_MINUTES,
            10**7,
            False,
            "Time",
        )
        time_dimension = routing.GetDimensionOrDie("Time")
        distance_dimension = routing.GetDimensionOrDie("Distance")
        solver = routing.solver()
        max_unserved = max(
            1,
            int(
                max((vehicle.cost_per_km_paise * vehicle.max_route_km for vehicle in vehicles), default=100_000)
                * max(1.0, objective_weights.unserved_shipments)
            ),
        )
        for index, shipment in enumerate(shipments):
            pickup_node = vehicle_count + index
            delivery_node = vehicle_count + shipment_count + index
            pickup_index = manager.NodeToIndex(pickup_node)
            delivery_index = manager.NodeToIndex(delivery_node)
            routing.AddPickupAndDelivery(pickup_index, delivery_index)
            solver.Add(routing.VehicleVar(pickup_index) == routing.VehicleVar(delivery_index))
            solver.Add(routing.ActiveVar(pickup_index) == routing.ActiveVar(delivery_index))
            solver.Add(
                time_dimension.CumulVar(pickup_index)
                <= time_dimension.CumulVar(delivery_index)
            )
            for node_index, earliest, latest in (
                (
                    pickup_index,
                    as_utc(shipment.earliest_pickup_at),
                    as_utc(shipment.latest_delivery_at),
                ),
                (
                    delivery_index,
                    as_utc(shipment.earliest_pickup_at),
                    as_utc(shipment.latest_delivery_at),
                ),
            ):
                cumul = time_dimension.CumulVar(node_index)
                solver.Add(cumul >= self._minutes(base_time, earliest))
                solver.Add(cumul <= self._minutes(base_time, latest))
            penalty = max_unserved * max(0.0, objective_weights.unserved_shipments)
            routing.AddDisjunction([pickup_index], int(penalty))
            routing.AddDisjunction([delivery_index], int(penalty))
            if not candidates[shipment.id]:
                solver.Add(routing.ActiveVar(pickup_index) == 0)
            else:
                compatible_vehicle_indices = [
                    index for index, vehicle in enumerate(vehicles)
                    if vehicle.id in candidates[shipment.id]
                ]
                routing.VehicleVar(pickup_index).SetValues(
                    compatible_vehicle_indices + [-1]
                )
                routing.VehicleVar(delivery_index).SetValues(
                    compatible_vehicle_indices + [-1]
                )
        for index, vehicle in enumerate(vehicles):
            start_index = routing.Start(index)
            end_index = routing.End(index)
            start_cumul = time_dimension.CumulVar(start_index)
            end_cumul = time_dimension.CumulVar(end_index)
            solver.Add(start_cumul >= self._minutes(base_time, as_utc(vehicle.available_from)))
            solver.Add(start_cumul <= self._minutes(base_time, as_utc(vehicle.available_until)))
            solver.Add(end_cumul <= self._minutes(base_time, as_utc(vehicle.available_until)))
            distance_dimension.CumulVar(end_index).SetMax(int(vehicle.max_route_km * 1000))

        parameters = pywrapcp.DefaultRoutingSearchParameters()
        parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PARALLEL_CHEAPEST_INSERTION
        )
        parameters.local_search_metaheuristic = routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
        parameters.time_limit.seconds = max(1, int(time_limit_seconds))
        parameters.time_limit.nanos = int((time_limit_seconds % 1) * 1_000_000_000)
        parameters.log_search = False
        solution = routing.SolveWithParameters(parameters)
        elapsed_ms = (time.perf_counter() - started) * 1000
        if solution is None:
            routing_status = routing.status()
            status_names = {
                routing_enums_pb2.RoutingSearchStatus.ROUTING_FAIL_TIMEOUT: "TIME_LIMIT",
                routing_enums_pb2.RoutingSearchStatus.ROUTING_INFEASIBLE: "INFEASIBLE",
                routing_enums_pb2.RoutingSearchStatus.ROUTING_FAIL: "FAILED",
                routing_enums_pb2.RoutingSearchStatus.ROUTING_INVALID: "INVALID_MODEL",
            }
            fallback_trips, fallback_assigned = self._greedy_repair(
                shipments, vehicles
            )
            unassigned = [
                self._unassigned(
                    shipment,
                    sorted(failures[shipment.id])
                    if not candidates[shipment.id]
                    else ["solver_left_unassigned"],
                )
                for shipment in shipments
                if shipment.id not in fallback_assigned
            ]
            return {
                "status": "FEASIBLE_GREEDY_FALLBACK" if fallback_trips else status_names.get(routing_status, "NO_SOLUTION"),
                "execution_time_ms": elapsed_ms,
                "trips": fallback_trips,
                "unassigned": unassigned,
            }

        trips: list[dict[str, Any]] = []
        assigned: set[str] = set()
        unassigned: list[dict[str, Any]] = []
        for vehicle_index, vehicle in enumerate(vehicles):
            index = routing.Start(vehicle_index)
            stop_nodes: list[tuple[int, int]] = []
            while not routing.IsEnd(index):
                node = manager.IndexToNode(index)
                if node >= vehicle_count:
                    stop_nodes.append((node, solution.Value(time_dimension.CumulVar(index))))
                index = solution.Value(routing.NextVar(index))
            if not stop_nodes:
                continue
            route_shipments: set[str] = set()
            start_eta = base_time + timedelta(
                minutes=solution.Value(time_dimension.CumulVar(routing.Start(vehicle_index)))
            )
            stops: list[dict[str, Any]] = [
                {
                    "seq": 0,
                    "kind": "START",
                    "location": vehicle.vehicle_code,
                    "lat": vehicle.current_lat,
                    "lon": vehicle.current_lon,
                    "shipment_id": None,
                    "shipment_reference": None,
                    "eta": start_eta,
                }
            ]
            total_distance_m = 0
            previous_node = vehicle_index
            for sequence, (node, eta_minutes) in enumerate(stop_nodes, start=1):
                total_distance_m += distance_callback(
                    manager.NodeToIndex(previous_node) if previous_node < len(coordinates) else routing.Start(vehicle_index),
                    manager.NodeToIndex(node),
                )
                previous_node = node
                if node < vehicle_count + shipment_count:
                    shipment_index = node - vehicle_count
                    shipment = shipments[shipment_index]
                    route_shipments.add(shipment.id)
                    kind = "PICKUP"
                    location = shipment.pickup_name
                    lat, lon = shipment.pickup_lat, shipment.pickup_lon
                else:
                    shipment_index = node - vehicle_count - shipment_count
                    shipment = shipments[shipment_index]
                    route_shipments.add(shipment.id)
                    kind = "DELIVERY"
                    location = shipment.delivery_name
                    lat, lon = shipment.delivery_lat, shipment.delivery_lon
                eta = base_time + timedelta(minutes=eta_minutes)
                stops.append(
                    {
                        "seq": sequence,
                        "kind": kind,
                        "location": location,
                        "lat": lat,
                        "lon": lon,
                        "shipment_id": shipment.id,
                        "shipment_reference": shipment.reference_code,
                        "eta": eta,
                    }
                )
            total_distance_m += distance_callback(
                manager.NodeToIndex(previous_node), routing.End(vehicle_index)
            )
            shipment_by_id = {shipment.id: shipment for shipment in shipments}
            detour_failures: set[str] = set()
            for shipment in shipments:
                if shipment.id not in route_shipments or shipment.max_detour_km is None:
                    continue
                pickup_position = next(
                    (i for i, stop in enumerate(stops) if stop.get("shipment_id") == shipment.id and stop["kind"] == "PICKUP"),
                    None,
                )
                delivery_position = next(
                    (i for i, stop in enumerate(stops) if stop.get("shipment_id") == shipment.id and stop["kind"] == "DELIVERY"),
                    None,
                )
                if pickup_position is None or delivery_position is None:
                    continue
                ridden_distance = sum(
                    self.distances.estimate(
                        (stops[i]["lat"], stops[i]["lon"]),
                        (stops[i + 1]["lat"], stops[i + 1]["lon"]),
                    ).distance_km
                    for i in range(pickup_position, delivery_position)
                )
                direct_distance = self.distances.estimate(
                    (shipment.pickup_lat, shipment.pickup_lon),
                    (shipment.delivery_lat, shipment.delivery_lon),
                ).distance_km
                if ridden_distance - direct_distance > shipment.max_detour_km:
                    detour_failures.add(shipment.id)
            if detour_failures:
                for shipment in shipments:
                    if shipment.id in detour_failures:
                        assigned.discard(shipment.id)
                        failures[shipment.id].add("maximum_detour_exceeded")
                        unassigned.append(
                            self._unassigned(shipment, ["maximum_detour_exceeded"])
                        )
                route_shipments.difference_update(detour_failures)
                stops = [
                    stop for stop in stops
                    if stop.get("shipment_id") not in detour_failures
                ]
                if not route_shipments:
                    continue
            load_kg = 0.0
            total_load = 0.0
            for stop in stops:
                shipment_id = stop.get("shipment_id")
                if shipment_id not in route_shipments:
                    continue
                weight = shipment_by_id[shipment_id].weight_kg
                if stop["kind"] == "PICKUP":
                    load_kg += weight
                    total_load = max(total_load, load_kg)
                elif stop["kind"] == "DELIVERY":
                    load_kg -= weight
            distance_km = sum(
                self.distances.estimate(
                    (stops[index]["lat"], stops[index]["lon"]),
                    (stops[index + 1]["lat"], stops[index + 1]["lon"]),
                ).distance_km
                for index in range(len(stops) - 1)
            )
            trips.append(
                {
                    "vehicle": vehicle,
                    "shipments": [shipment for shipment in shipments if shipment.id in route_shipments],
                    "stops": stops,
                    "distance_km": distance_km,
                    "duration_minutes": (
                        solution.Value(time_dimension.CumulVar(routing.End(vehicle_index)))
                        - solution.Value(time_dimension.CumulVar(routing.Start(vehicle_index)))
                    ),
                            "end_at": base_time + timedelta(
                                minutes=solution.Value(time_dimension.CumulVar(routing.End(vehicle_index)))
                            ),
                    "total_load_kg": total_load,
                }
            )
            assigned.update(route_shipments)
        vehicle_states = {
            plan["vehicle"].id: (
                (plan["stops"][-1]["lat"], plan["stops"][-1]["lon"]),
                plan["end_at"],
            )
            for plan in trips
        }
        repair_trips, repair_assigned = self._greedy_repair(
            shipments,
            vehicles,
            shipment_ids={shipment.id for plan in trips for shipment in plan["shipments"]},
            vehicle_states=vehicle_states,
        )
        trips.extend(repair_trips)
        assigned.update(repair_assigned)
        unassigned = [
            item for item in unassigned if item["shipment_id"] not in assigned
        ]
        unassigned_ids = {item["shipment_id"] for item in unassigned}
        for shipment in shipments:
            if shipment.id not in assigned and shipment.id not in unassigned_ids:
                reasons = (
                    sorted(failures[shipment.id])
                    if not candidates[shipment.id]
                    else ["solver_left_unassigned"]
                )
                unassigned.append(self._unassigned(shipment, reasons))
        status = (
            "OPTIMAL"
            if routing.status() == routing_enums_pb2.RoutingSearchStatus.ROUTING_OPTIMAL
            else "FEASIBLE_WITH_GREEDY_REPAIR" if repair_trips else "FEASIBLE"
        )
        return {
            "status": status,
            "execution_time_ms": elapsed_ms,
            "trips": trips,
            "unassigned": unassigned,
        }

    @staticmethod
    def _minutes(origin: datetime, value: datetime) -> int:
        return int((value - origin).total_seconds() // 60)

    @staticmethod
    def _unassigned(shipment: Shipment, reasons: list[str]) -> dict[str, Any]:
        return {
            "shipment_id": shipment.id,
            "shipment_reference": shipment.reference_code,
            "reasons": reasons,
        }

    def _greedy_repair(
        self,
        shipments: Sequence[Shipment],
        vehicles: Sequence[Vehicle],
        *,
        shipment_ids: set[str] | None = None,
        vehicle_states: dict[str, tuple[tuple[float, float], datetime]] | None = None,
    ) -> tuple[list[dict[str, Any]], set[str]]:
        """Schedule additional feasible routes using the remaining vehicle time."""
        assigned_ids = set(shipment_ids or ())
        states = vehicle_states or {}
        remaining = sorted(
            (
                shipment for shipment in shipments
                if shipment.id not in assigned_ids
                and any(
                    shipment.weight_kg <= vehicle.capacity_kg
                    and vehicle.supports_handling(shipment.handling_type)
                    and shipment.commodity
                    in VEHICLE_COMMODITIES.get(vehicle.vehicle_type, set())
                    for vehicle in vehicles
                )
            ),
            key=lambda shipment: (
                as_utc(shipment.earliest_pickup_at),
                shipment.reference_code,
            ),
        )
        plans: list[dict[str, Any]] = []
        added_shipments: set[str] = set()
        for vehicle in vehicles:
            location, available_from = states.get(
                vehicle.id,
                (
                    (vehicle.current_lat, vehicle.current_lon),
                    as_utc(vehicle.available_from),
                ),
            )
            while remaining:
                options = []
                for shipment in remaining:
                    if not check_shipment_vehicle(
                        shipment,
                        vehicle,
                        self.distances,
                        current_location=location,
                        available_from=available_from,
                    ).is_compatible:
                        continue
                    plan = self._schedule_route(
                        [shipment],
                        vehicle,
                        current_location=location,
                        available_from=available_from,
                    )
                    if plan is not None:
                        options.append((plan["distance_km"], shipment.reference_code, shipment, plan))
                if not options:
                    break
                _, _, shipment, plan = min(options, key=lambda item: (item[0], item[1]))
                route_shipments = [shipment]
                remaining.remove(shipment)
                added_shipments.add(shipment.id)
                for candidate in list(remaining):
                    if not check_shipment_vehicle(
                        candidate,
                        vehicle,
                        self.distances,
                        current_location=location,
                        available_from=available_from,
                    ).is_compatible:
                        continue
                    combined = self._schedule_route(
                        route_shipments + [candidate],
                        vehicle,
                        current_location=location,
                        available_from=available_from,
                    )
                    if combined is not None:
                        route_shipments.append(candidate)
                        plan = combined
                        added_shipments.add(candidate.id)
                        remaining.remove(candidate)
                plans.append(plan)
                last_stop = plan["stops"][-1]
                location = (last_stop["lat"], last_stop["lon"])
                available_from = plan["end_at"]
        return plans, added_shipments

    def _schedule_route(
        self,
        shipments: list[Shipment],
        vehicle: Vehicle,
        *,
        current_location: tuple[float, float] | None = None,
        available_from: datetime | None = None,
    ) -> dict[str, Any] | None:
        ordered_shipments = sorted(
            shipments,
            key=lambda item: (as_utc(item.earliest_pickup_at), item.reference_code),
        )
        events: list[tuple[Shipment, str]] = []
        best_route: dict[str, Any] | None = None
        for shipment in ordered_shipments:
            pickup = (shipment, "PICKUP")
            delivery = (shipment, "DELIVERY")
            best_events: list[tuple[Shipment, str]] | None = None
            best_candidate: dict[str, Any] | None = None
            for pickup_position in range(len(events) + 1):
                with_pickup = events[:pickup_position] + [pickup] + events[pickup_position:]
                for delivery_position in range(pickup_position + 1, len(with_pickup) + 1):
                    proposed = (
                        with_pickup[:delivery_position]
                        + [delivery]
                        + with_pickup[delivery_position:]
                    )
                    candidate = self._schedule_events(
                        proposed,
                        vehicle,
                        current_location=current_location,
                        available_from=available_from,
                    )
                    if candidate is not None and (
                        best_candidate is None
                        or candidate["distance_km"] < best_candidate["distance_km"]
                    ):
                        best_candidate = candidate
                        best_events = proposed
            if best_candidate is None or best_events is None:
                return None
            events = best_events
            best_route = best_candidate
        return best_route

    def _schedule_events(
        self,
        events: list[tuple[Shipment, str]],
        vehicle: Vehicle,
        *,
        current_location: tuple[float, float] | None = None,
        available_from: datetime | None = None,
    ) -> dict[str, Any] | None:
        location = current_location or (vehicle.current_lat, vehicle.current_lon)
        current_time = as_utc(available_from or vehicle.available_from)
        start_time = current_time
        total_distance = 0.0
        current_load = 0.0
        peak_load = 0.0
        stops: list[dict[str, Any]] = [
            {
                "seq": 0,
                "kind": "START",
                "location": vehicle.vehicle_code,
                "lat": location[0],
                "lon": location[1],
                "shipment_id": None,
                "shipment_reference": None,
                "eta": start_time,
            }
        ]
        direct_distances: dict[str, float] = {}
        for shipment, kind in events:
            if kind == "PICKUP":
                if not vehicle.supports_handling(shipment.handling_type):
                    return None
                if shipment.commodity not in VEHICLE_COMMODITIES.get(vehicle.vehicle_type, set()):
                    return None
            point = (
                (shipment.pickup_lat, shipment.pickup_lon)
                if kind == "PICKUP"
                else (shipment.delivery_lat, shipment.delivery_lon)
            )
            leg = self.distances.estimate(location, point)
            total_distance += leg.distance_km
            current_time += timedelta(minutes=leg.duration_minutes)
            if kind == "PICKUP":
                current_time = max(current_time, as_utc(shipment.earliest_pickup_at))
                current_load += shipment.weight_kg
                peak_load = max(peak_load, current_load)
                direct_distances[shipment.id] = self.distances.estimate(
                    (shipment.pickup_lat, shipment.pickup_lon),
                    (shipment.delivery_lat, shipment.delivery_lon),
                ).distance_km
            else:
                if current_time > as_utc(shipment.latest_delivery_at):
                    return None
                pickup_position = next(
                    (
                        index for index, stop in enumerate(stops)
                        if stop["shipment_id"] == shipment.id and stop["kind"] == "PICKUP"
                    ),
                    None,
                )
                if pickup_position is None:
                    return None
                ridden_distance = sum(
                    self.distances.estimate(
                        (stops[index]["lat"], stops[index]["lon"]),
                        (stops[index + 1]["lat"], stops[index + 1]["lon"]),
                    ).distance_km
                    for index in range(pickup_position, len(stops) - 1)
                ) + leg.distance_km
                if (
                    shipment.max_detour_km is not None
                    and ridden_distance - direct_distances[shipment.id] > shipment.max_detour_km
                ):
                    return None
                current_load -= shipment.weight_kg
            if current_load < -0.001 or peak_load > vehicle.capacity_kg:
                return None
            if total_distance > vehicle.max_route_km:
                return None
            if current_time > as_utc(vehicle.available_until):
                return None
            lat, lon = point
            stops.append(
                {
                    "seq": len(stops),
                    "kind": kind,
                    "location": shipment.pickup_name if kind == "PICKUP" else shipment.delivery_name,
                    "lat": lat,
                    "lon": lon,
                    "shipment_id": shipment.id,
                    "shipment_reference": shipment.reference_code,
                    "eta": current_time,
                }
            )
            if kind == "PICKUP":
                current_time += timedelta(minutes=10)
            else:
                current_time += timedelta(minutes=5)
            location = point
        return {
            "vehicle": vehicle,
            "shipments": list({shipment.id: shipment for shipment, _ in events}.values()),
            "stops": stops,
            "distance_km": total_distance,
            "duration_minutes": (current_time - start_time).total_seconds() / 60,
            "end_at": current_time,
            "total_load_kg": peak_load,
        }
