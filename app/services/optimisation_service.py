"""Optimisation orchestration and persisted run reporting."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import get_settings
from app.core.exceptions import ConflictError, NotFoundError, ValidationAppError
from app.models import (
    OptimisationRun,
    OptimisationRunStatus,
    Shipment,
    ShipmentCostAllocation,
    ShipmentStatus,
    Trip,
    TripShipment,
    TripStatus,
    Vehicle,
    VehicleStatus,
)
from app.optimisation.baselines import run_baseline
from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.optimisation.vrp_solver import VehicleRoutingOptimizer
from app.repositories.optimisation_repository import RunRepository
from app.schemas.optimisation import (
    AssignmentResult,
    BaselineMethodResult,
    ComparisonRead,
    OptimisationMetrics,
    OptimisationRunRead,
    OptimisationRunRequest,
    StopSchema,
    TripAllocationSchema,
    TripSummary,
)
from app.utils.ids import next_reference_code
from app.utils.money import allocate_proportional_paise, compute_trip_costs, paise_to_inr_str


METRIC_DEFINITIONS = {
    "total_cost_paise": "Sum of fixed plus distance-based estimated costs for all generated trips.",
    "cost_per_kg_paise": "Total estimated cost divided by served shipment weight; null when no weight is served.",
    "total_route_km": "Sum of synthetic estimated distance for every trip, including vehicle approach distance.",
    "empty_km": "Estimated distance from each vehicle's recorded location to its first pickup.",
    "vehicle_utilisation_pct": "Peak simultaneous route load divided by the summed payload capacity of generated trips.",
    "fulfilment_rate_pct": "Served shipment count divided by input shipment count.",
    "trip_count": "Number of trips/vehicle routes returned by the method.",
    "avg_delivery_delay_minutes": "Mean positive lateness against shipment delivery deadlines; zero for hard-window MVP plans.",
    "unassigned_count": "Number of input shipments not assigned to a trip.",
}


class OptimisationService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.distances = SyntheticDistanceMatrix()

    def run(
        self,
        request: OptimisationRunRequest,
        *,
        exclude_vehicle_ids: list[str] | None = None,
    ) -> OptimisationRunRead:
        scope = request.shipment_scope.upper()
        if scope not in {"AVAILABLE", "SELECTED"}:
            raise ValidationAppError("shipment_scope must be AVAILABLE or SELECTED")
        if scope == "SELECTED":
            if not request.selected_shipment_ids:
                raise ValidationAppError("selected_shipment_ids is required for SELECTED scope")
            shipments = list(
                self.db.scalars(
                    select(Shipment).where(Shipment.id.in_(request.selected_shipment_ids))
                ).all()
            )
            if len(shipments) != len(set(request.selected_shipment_ids)):
                raise NotFoundError("One or more selected shipments do not exist")
            if any(shipment.status != ShipmentStatus.AVAILABLE.value for shipment in shipments):
                raise ConflictError("Only AVAILABLE shipments can be optimised")
        else:
            shipments = list(
                self.db.scalars(
                    select(Shipment)
                    .where(Shipment.status == ShipmentStatus.AVAILABLE.value)
                    .order_by(Shipment.created_at, Shipment.id)
                ).all()
            )
        vehicle_query = select(Vehicle).where(Vehicle.status == VehicleStatus.AVAILABLE.value)
        active_vehicle_ids = self.db.scalars(
            select(Trip.vehicle_id).where(
                Trip.status.in_(
                    [TripStatus.PROPOSED.value, TripStatus.AWAITING_APPROVAL.value, TripStatus.CONFIRMED.value]
                )
            )
        ).all()
        exclusions = set(exclude_vehicle_ids or []) | set(active_vehicle_ids)
        if exclusions:
            vehicle_query = vehicle_query.where(Vehicle.id.not_in(exclusions))
        vehicles = list(self.db.scalars(vehicle_query.order_by(Vehicle.vehicle_code)).all())
        settings = get_settings()
        time_limit = min(request.solver_time_limit_seconds, 120.0)
        result = VehicleRoutingOptimizer(self.distances).solve(
            shipments,
            vehicles,
            time_limit_seconds=time_limit,
            objective_weights=request.objective_weights,
        )
        baseline_results = {}
        if request.include_baselines:
            baseline_results = {
                "independent": run_baseline("independent", shipments, vehicles, self.distances),
                "greedy_nearest": run_baseline("greedy_nearest", shipments, vehicles, self.distances),
            }
        run = OptimisationRun(
            run_code=next_reference_code(
                list(self.db.scalars(select(OptimisationRun.run_code)).all()), "OR", width=4
            ),
            status=OptimisationRunStatus.COMPLETED.value,
            shipment_scope=scope,
            selected_shipment_ids=request.selected_shipment_ids,
            objective_weights=request.objective_weights.model_dump(),
            solver_config={
                "time_limit_seconds": time_limit,
                "seed": request.scenario_seed if request.scenario_seed is not None else settings.solver_seed,
                "solver": "Google OR-Tools RoutingModel",
                "simplifications": [
                    "Synthetic straight-line distance multiplied by a fixed road factor.",
                    "Hard delivery windows; lateness is not traded against cost.",
                    "Empty-kilometre objective is approximated by a small distance-cost weight.",
                    "The core solver plans one route per vehicle; deterministic repair may schedule sequential additional trips.",
                ],
            },
            distance_source=self.distances.source,
            solver_status=result["status"],
            execution_time_ms=result["execution_time_ms"],
            unassigned=result["unassigned"],
            baselines=baseline_results,
            input_shipment_ids=[item.id for item in shipments],
            input_vehicle_ids=[item.id for item in vehicles],
            cost_assumptions={
                "currency": "INR",
                "money_storage": "integer paise",
                "distance_source": self.distances.source,
                "handling_surcharge_paise": 0,
                "cost_note": "Simulated estimate; not a transporter quote.",
            },
            is_synthetic=all(item.is_synthetic for item in shipments) if shipments else True,
        )
        self.db.add(run)
        self.db.flush()
        trip_codes = list(self.db.scalars(select(Trip.trip_code)).all())
        assignments: list[AssignmentResult] = []
        for trip_index, plan in enumerate(result["trips"], start=1):
            vehicle: Vehicle = plan["vehicle"]
            trip_shipments: list[Shipment] = plan["shipments"]
            base, distance_cost, surcharge, total_cost = compute_trip_costs(
                fixed_trip_cost_paise=vehicle.fixed_trip_cost_paise,
                cost_per_km_paise=vehicle.cost_per_km_paise,
                distance_km=plan["distance_km"],
            )
            total_weight = sum(item.weight_kg for item in trip_shipments)
            peak_load = plan["total_load_kg"]
            allocations = allocate_proportional_paise(
                total_cost, [item.weight_kg for item in trip_shipments]
            )
            trip = Trip(
                trip_code=next_reference_code(trip_codes, "TR", width=4),
                vehicle_id=vehicle.id,
                optimisation_run_id=run.id,
                ordered_stops=[
                    {
                        **stop,
                        "eta": stop["eta"].isoformat() if stop.get("eta") is not None else None,
                    }
                    for stop in plan["stops"]
                ],
                total_load_kg=peak_load,
                capacity_utilisation_pct=peak_load / vehicle.capacity_kg * 100,
                total_distance_km=plan["distance_km"],
                estimated_duration_minutes=plan["duration_minutes"],
                estimated_total_cost_paise=total_cost,
                status=TripStatus.AWAITING_APPROVAL.value,
                requires_human_approval=True,
                is_synthetic=vehicle.is_synthetic and all(item.is_synthetic for item in trip_shipments),
            )
            trip_codes.append(trip.trip_code)
            self.db.add(trip)
            self.db.flush()
            allocation_schemas: list[TripAllocationSchema] = []
            for shipment, allocated in zip(trip_shipments, allocations):
                pickup_seq = next(
                    stop["seq"] for stop in plan["stops"]
                    if stop["kind"] == "PICKUP" and stop["shipment_id"] == shipment.id
                )
                delivery_seq = next(
                    stop["seq"] for stop in plan["stops"]
                    if stop["kind"] == "DELIVERY" and stop["shipment_id"] == shipment.id
                )
                self.db.add(
                    TripShipment(
                        trip_id=trip.id,
                        shipment_id=shipment.id,
                        pickup_seq=pickup_seq,
                        delivery_seq=delivery_seq,
                    )
                )
                share = shipment.weight_kg / total_weight if total_weight else 0
                explanation = (
                    f"Proportional-by-weight baseline: {shipment.weight_kg:.2f} kg / "
                    f"{total_weight:.2f} kg = {share * 100:.2f}% of "
                    f"{paise_to_inr_str(total_cost)} INR."
                )
                self.db.add(
                    ShipmentCostAllocation(
                        trip_id=trip.id,
                        shipment_id=shipment.id,
                        base_cost_paise=base,
                        distance_cost_paise=distance_cost,
                        handling_surcharge_paise=surcharge,
                        trip_total_cost_paise=total_cost,
                        shipment_weight_kg=shipment.weight_kg,
                        total_trip_weight_kg=total_weight,
                        allocation_share=share,
                        allocated_cost_paise=allocated,
                        explanation=explanation,
                    )
                )
                shipment.status = ShipmentStatus.PROPOSED.value
                allocation_schemas.append(
                    TripAllocationSchema(
                        shipment_id=shipment.id,
                        shipment_reference=shipment.reference_code,
                        shipment_weight_kg=shipment.weight_kg,
                        allocated_cost_paise=allocated,
                        allocated_cost_inr=paise_to_inr_str(allocated),
                        allocation_share=share,
                        explanation=explanation,
                    )
                )
            trip_summary = TripSummary(
                id=trip.id,
                trip_code=trip.trip_code,
                vehicle_id=vehicle.id,
                vehicle_code=vehicle.vehicle_code,
                status=trip.status,
                total_load_kg=trip.total_load_kg,
                capacity_utilisation_pct=trip.capacity_utilisation_pct,
                total_distance_km=trip.total_distance_km,
                estimated_duration_minutes=trip.estimated_duration_minutes,
                estimated_total_cost_paise=trip.estimated_total_cost_paise,
                estimated_total_cost_inr=paise_to_inr_str(total_cost),
                shipment_count=len(trip_shipments),
                requires_human_approval=True,
                is_synthetic=trip.is_synthetic,
            )
            assignments.append(
                AssignmentResult(
                    trip=trip_summary,
                    stops=[StopSchema.model_validate(stop) for stop in plan["stops"]],
                    allocations=allocation_schemas,
                )
            )
        run.metrics = self._metrics(result, shipments)
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        return self._run_read(run, assignments)

    def run_from_ids(
        self, shipment_ids: list[str], *, exclude_vehicle_ids: list[str]
    ) -> dict[str, Any]:
        if not shipment_ids:
            return {"assignments": [], "unassigned": []}
        request = OptimisationRunRequest(
            shipment_scope="SELECTED",
            selected_shipment_ids=shipment_ids,
            include_baselines=False,
            solver_time_limit_seconds=get_settings().solver_time_limit_seconds,
        )
        result = self.run(request, exclude_vehicle_ids=exclude_vehicle_ids)
        from app.services.trip_service import TripService

        trip_service = TripService(self.db)
        assignments = [
            trip_service.get(assignment.trip.id)
            for assignment in result.assignments
        ]
        return {"assignments": assignments, "unassigned": result.unassigned}

    def get(self, run_id: str) -> OptimisationRunRead:
        run = self.db.scalar(
            select(OptimisationRun)
            .options(
                selectinload(OptimisationRun.trips)
                .selectinload(Trip.shipment_links)
                .selectinload(TripShipment.shipment),
                selectinload(OptimisationRun.trips).selectinload(Trip.cost_allocations),
                selectinload(OptimisationRun.trips).selectinload(Trip.vehicle),
            )
            .where(OptimisationRun.id == run_id)
        )
        if run is None:
            raise NotFoundError(f"Optimisation run {run_id} not found")
        assignments = [self._assignment(trip) for trip in run.trips]
        return self._run_read(run, assignments)

    def comparison(self, run_id: str) -> ComparisonRead:
        run = self.db.get(OptimisationRun, run_id)
        if run is None:
            raise NotFoundError(f"Optimisation run {run_id} not found")
        methods = [
            BaselineMethodResult(
                method="proposed",
                label="OR-Tools proposed routing",
                metrics=self._metrics_schema(run.metrics),
                raw={
                    "assignments": [
                        {
                            "trip_id": trip.id,
                            "trip_code": trip.trip_code,
                            "vehicle_id": trip.vehicle_id,
                            "shipment_ids": trip.shipment_ids,
                            "distance_km": trip.total_distance_km,
                        }
                        for trip in run.trips
                    ],
                    "unassigned": run.unassigned,
                    "solver_status": run.solver_status,
                    "execution_time_ms": run.execution_time_ms,
                },
            )
        ]
        for key, label in (
            ("independent", "Independent allocation"),
            ("greedy_nearest", "Greedy nearest vehicle"),
        ):
            raw = run.baselines.get(key)
            if raw:
                methods.append(
                    BaselineMethodResult(
                        method=key,
                        label=label,
                        metrics=self._metrics_schema(raw["metrics"]),
                        raw=raw,
                    )
                )
        proposed_metrics = run.metrics
        improvements: dict[str, dict[str, float | None]] = {}
        for baseline in methods[1:]:
            baseline_metrics = baseline.metrics.model_dump()
            changes: dict[str, float | None] = {}
            for key in ("total_cost_paise", "empty_km", "unassigned_count"):
                base_value = baseline_metrics[key]
                proposed_value = proposed_metrics.get(key)
                changes[key] = (
                    round((base_value - proposed_value) / base_value * 100, 2)
                    if base_value and proposed_value is not None else None
                )
            improvements[baseline.method] = changes
        return ComparisonRead(
            run_id=run.id,
            run_code=run.run_code,
            methods=methods,
            improvement_vs_baselines=improvements,
            metric_definitions=METRIC_DEFINITIONS,
            disclaimer="Calculated from this run's synthetic input; no improvement is guaranteed.",
        )

    @staticmethod
    def _metrics(result: dict[str, Any], shipments: list[Shipment]) -> dict[str, Any]:
        trips = result["trips"]
        total_cost = 0
        total_distance = 0.0
        empty_km = 0.0
        served_weight_total = 0.0
        peak_load_total = 0.0
        capacity_total = 0.0
        for plan in trips:
            vehicle = plan["vehicle"]
            base, distance, surcharge, cost = compute_trip_costs(
                fixed_trip_cost_paise=vehicle.fixed_trip_cost_paise,
                cost_per_km_paise=vehicle.cost_per_km_paise,
                distance_km=plan["distance_km"],
            )
            total_cost += cost
            total_distance += plan["distance_km"]
            peak_load_total += plan["total_load_kg"]
            served_weight_total += sum(
                shipment.weight_kg for shipment in plan["shipments"]
            )
            capacity_total += vehicle.capacity_kg
            first_pickup = next(
                (stop for stop in plan["stops"] if stop["kind"] == "PICKUP"), None
            )
            if first_pickup is not None:
                empty_km += self_distance(
                    (vehicle.current_lat, vehicle.current_lon),
                    (first_pickup["lat"], first_pickup["lon"]),
                )
        served = sum(len(plan["shipments"]) for plan in trips)
        total = len(shipments)
        unassigned = len(result["unassigned"])
        return {
            "total_cost_paise": total_cost,
            "total_cost_inr": paise_to_inr_str(total_cost),
            "cost_per_kg_paise": (
                round(total_cost / served_weight_total) if served_weight_total else None
            ),
            "total_route_km": round(total_distance, 3),
            "empty_km": round(empty_km, 3),
            "vehicle_utilisation_pct": (
                round(peak_load_total / capacity_total * 100, 2)
                if capacity_total
                else 0.0
            ),
            "fulfilment_rate_pct": round(served / total * 100, 2) if total else 0.0,
            "trip_count": len(trips),
            "avg_delivery_delay_minutes": 0.0,
            "unassigned_count": unassigned,
            "total_shipments": total,
        }

    @staticmethod
    def _metrics_schema(metrics: dict[str, Any]) -> OptimisationMetrics:
        return OptimisationMetrics.model_validate(
            {
                **metrics,
                "total_cost_inr": metrics.get(
                    "total_cost_inr", paise_to_inr_str(metrics.get("total_cost_paise", 0))
                ),
            }
        )

    def _run_read(
        self, run: OptimisationRun, assignments: list[AssignmentResult]
    ) -> OptimisationRunRead:
        return OptimisationRunRead(
            id=run.id,
            run_code=run.run_code,
            status=run.status,
            shipment_scope=run.shipment_scope,
            objective_weights=run.objective_weights,
            solver_config=run.solver_config,
            distance_source=run.distance_source,
            solver_status=run.solver_status,
            execution_time_ms=run.execution_time_ms,
            metrics=run.metrics,
            unassigned=run.unassigned,
            input_shipment_ids=run.input_shipment_ids,
            input_vehicle_ids=run.input_vehicle_ids,
            cost_assumptions=run.cost_assumptions,
            baselines=run.baselines,
            is_synthetic=run.is_synthetic,
            created_at=run.created_at,
            assignments=assignments,
        )

    def _assignment(self, trip: Trip) -> AssignmentResult:
        shipments = {link.shipment_id: link.shipment for link in trip.shipment_links}
        allocations = {allocation.shipment_id: allocation for allocation in trip.cost_allocations}
        allocation_schemas = [
            TripAllocationSchema(
                shipment_id=shipment_id,
                shipment_reference=shipments[shipment_id].reference_code,
                shipment_weight_kg=allocations[shipment_id].shipment_weight_kg,
                allocated_cost_paise=allocations[shipment_id].allocated_cost_paise,
                allocated_cost_inr=paise_to_inr_str(allocations[shipment_id].allocated_cost_paise),
                allocation_share=allocations[shipment_id].allocation_share,
                explanation=allocations[shipment_id].explanation,
            )
            for shipment_id in shipments if shipment_id in allocations
        ]
        summary = TripSummary(
            id=trip.id,
            trip_code=trip.trip_code,
            vehicle_id=trip.vehicle_id,
            vehicle_code=trip.vehicle.vehicle_code,
            status=trip.status,
            total_load_kg=trip.total_load_kg,
            capacity_utilisation_pct=trip.capacity_utilisation_pct,
            total_distance_km=trip.total_distance_km,
            estimated_duration_minutes=trip.estimated_duration_minutes,
            estimated_total_cost_paise=trip.estimated_total_cost_paise,
            estimated_total_cost_inr=paise_to_inr_str(trip.estimated_total_cost_paise),
            shipment_count=len(shipments),
            requires_human_approval=trip.requires_human_approval,
            is_synthetic=trip.is_synthetic,
        )
        stops = []
        for entry in trip.ordered_stops:
            stop = dict(entry)
            if stop.get("shipment_id") in shipments:
                stop["shipment_reference"] = shipments[stop["shipment_id"]].reference_code
            stops.append(StopSchema.model_validate(stop))
        return AssignmentResult(trip=summary, stops=stops, allocations=allocation_schemas)


def self_distance(origin: tuple[float, float], destination: tuple[float, float]) -> float:
    return SyntheticDistanceMatrix().estimate(origin, destination).distance_km
