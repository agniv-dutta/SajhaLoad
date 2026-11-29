"""Tool-allowlisted assistant orchestration; no model-side database access."""

from __future__ import annotations

import json
import re
from typing import Any

from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.ai.groq_provider import GroqProvider
from app.ai.mock_provider import MockProvider
from app.ai.provider import AssistantProvider
from app.ai.tools import ALLOWED_TOOL_NAMES, TOOL_ARGUMENT_SCHEMAS
from app.core.config import get_settings
from app.core.exceptions import (
    AppError,
    ConflictError,
    DependencyUnavailableError,
    NotFoundError,
)
from app.core.logging import get_logger
from app.models import AssistantToolCall, Shipment, Vehicle, VehicleStatus
from app.optimisation.compatibility import check_shipment_vehicle
from app.optimisation.distance_matrix import SyntheticDistanceMatrix
from app.schemas.assistant import (
    AssistantMessageRequest,
    AssistantMessageResponse,
    ProviderStatus,
    ToolCallResult,
)
from app.schemas.optimisation import OptimisationRunRequest
from app.schemas.shipment import ShipmentCreate
from app.services.backhaul_service import BackhaulService
from app.services.optimisation_service import OptimisationService
from app.services.shipment_service import ShipmentService
from app.services.trip_service import TripService
from app.services.vehicle_service import VehicleService
from app.utils.ids import sanitize_text

logger = get_logger("services.assistant")


class AssistantService:
    def __init__(self, db: Session) -> None:
        self.db = db
        settings = get_settings()
        provider = settings.llm_provider.lower()
        self.provider: AssistantProvider
        if provider == "mock":
            self.provider = MockProvider()
        elif settings.groq_configured:
            try:
                self.provider = GroqProvider()
            except Exception as exc:  # noqa: BLE001 - never fail assistant startup
                logger.warning(
                    "could not construct Groq provider (%s: %s); using mock",
                    type(exc).__name__,
                    exc,
                )
                self.provider = MockProvider()
        else:
            self.provider = MockProvider()

    def status(self) -> ProviderStatus:
        return ProviderStatus(**self.provider.status())

    def message(self, request: AssistantMessageRequest) -> AssistantMessageResponse:
        self._fallback_used = False
        lowered = request.message.lower()
        if any(word in lowered for word in ("confirm booking", "book it", "confirm trip", "take payment")):
            return AssistantMessageResponse(
                reply="I cannot confirm or book trips or take payments. Use the separate human approval endpoint after reviewing a proposal.",
                provider=self.provider.name,
                model=self.provider.model,
                language=request.language,
            )
        analysis = self._analyze(request.message, request.language)
        extracted = analysis.get("extracted_fields", {})
        if not isinstance(extracted, dict):
            extracted = {}
        shipment_intent = bool(extracted) or any(
            word in lowered for word in ("shipment", "cargo", "freight", "send ", "ready tomorrow")
        )
        missing = self._missing_shipment_fields(extracted) if shipment_intent else []
        tool_results: list[ToolCallResult] = []
        tool_calls = analysis.get("tool_calls", [])
        if not isinstance(tool_calls, list):
            tool_calls = []
        for requested in tool_calls[:4]:
            if not isinstance(requested, dict):
                continue
            name = requested.get("name")
            arguments = requested.get("arguments", {})
            if name not in ALLOWED_TOOL_NAMES:
                tool_results.append(
                    self._record(
                        str(name)[:64],
                        {},
                        "REJECTED",
                        error="Tool is not allowlisted.",
                    )
                )
                continue
            if name in {
                "create_shipment_draft",
                "run_optimisation",
                "simulate_vehicle_cancellation",
            } and not request.allow_side_effects:
                tool_results.append(
                    self._record(
                        name,
                        {},
                        "REJECTED",
                        error="State-changing tool requires allow_side_effects=true.",
                    )
                )
                continue
            result = self._execute_tool(name, arguments)
            tool_results.append(result)
        reply = str(analysis.get("reply") or "")[:2000]
        if "explain" in lowered:
            trip_facts = next(
                (
                    call.result for call in tool_results
                    if call.status == "SUCCEEDED"
                    and isinstance(call.result, dict)
                    and "trip_code" in call.result
                    and "status" in call.result
                ),
                None,
            )
            if trip_facts:
                explained = self._analyze(
                    request.message,
                    request.language,
                    facts={"trip": trip_facts},
                )
                if explained.get("reply"):
                    reply = str(explained["reply"])[:2000]
            elif not tool_results:
                reply = (
                    "Share a trip ID or trip code, then ask for an explanation. "
                    "I only explain facts returned by the backend."
                )
        needs_clarification = bool(missing)
        if missing:
            fields = ", ".join(missing)
            clarification = f" To prepare a shipment draft, please provide: {fields}."
            reply = (reply + clarification).strip()
        if not reply:
            reply = "I can help with a simulated logistics plan. Please provide the missing shipment details."
        provider_name = self.provider.name
        model_name = self.provider.model
        response = AssistantMessageResponse(
            reply=reply,
            provider=provider_name,
            model=model_name,
            tool_calls=tool_results,
            needs_clarification=needs_clarification,
            extracted_fields=extracted,
            missing_fields=missing,
            language=request.language,
        )
        if self._fallback_used:
            response.provider = "mock"
            response.model = "deterministic-mock"
            response.disclaimers.append(
                "The Groq provider was unavailable for this reply, so the deterministic mock answered instead."
            )
        return response

    def _analyze(
        self,
        message: str,
        language: str,
        facts: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """Run the configured provider, falling back to the mock on failure."""
        try:
            return self.provider.analyze(message, language, facts)
        except DependencyUnavailableError as exc:
            logger.warning(
                "assistant provider '%s' failed (%s); falling back to mock",
                self.provider.name,
                exc,
            )
            self._fallback_used = True
            return MockProvider().analyze(message, language, facts)

    def _execute_tool(self, name: str, arguments: Any) -> ToolCallResult:
        if not isinstance(arguments, dict):
            arguments = {}
        schema = TOOL_ARGUMENT_SCHEMAS[name]
        try:
            parsed = schema.model_validate(arguments)
        except ValidationError as exc:
            return self._record(
                name,
                {},
                "REJECTED",
                error="Tool arguments failed schema validation.",
                details={"errors": exc.errors()},
            )
        validated = parsed.model_dump(mode="json")
        audit_args = self._audit_arguments(name, validated)
        try:
            result = self._invoke(name, parsed)
        except AppError as exc:
            return self._record(
                name,
                audit_args,
                "FAILED",
                error=exc.message,
                details={"code": exc.code},
            )
        except (ValueError, TypeError) as exc:
            return self._record(
                name,
                audit_args,
                "FAILED",
                error=str(exc),
            )
        result_value = result.model_dump(mode="json") if hasattr(result, "model_dump") else result
        return self._record(name, audit_args, "SUCCEEDED", result=result_value)

    def _invoke(self, name: str, args: Any) -> Any:
        if name == "create_shipment_draft":
            payload = ShipmentCreate.model_validate(
                {**args.model_dump(), "status": "DRAFT"}
            )
            return ShipmentService(self.db).create(payload)
        if name == "list_available_vehicles":
            items, _ = VehicleService(self.db).list(
                limit=100, offset=0, status=VehicleStatus.AVAILABLE
            )
            return {"items": [item.model_dump(mode="json") for item in items]}
        if name == "find_compatible_shipments":
            shipment = self.db.get(Shipment, args.shipment_id)
            if shipment is None:
                raise NotFoundError(f"Shipment {args.shipment_id} not found")
            vehicles = self.db.scalars(
                select(Vehicle).where(Vehicle.status == VehicleStatus.AVAILABLE.value)
            ).all()
            matrix = SyntheticDistanceMatrix()
            matches = []
            for vehicle in vehicles:
                check = check_shipment_vehicle(shipment, vehicle, matrix)
                matches.append({
                    "vehicle_id": vehicle.id,
                    "vehicle_code": vehicle.vehicle_code,
                    "is_compatible": check.is_compatible,
                    "failed_constraints": check.failed_constraints,
                    "distance_km": round(check.distance_km, 3),
                })
            return {"shipment_id": shipment.id, "vehicles": matches}
        if name == "run_optimisation":
            return OptimisationService(self.db).run(args)
        if name == "get_trip_details":
            from app.models import Trip

            trip = self.db.get(Trip, args.trip_id)
            if trip is None:
                trip = self.db.scalar(select(Trip).where(Trip.trip_code == args.trip_id))
            if trip is None:
                raise NotFoundError(f"Trip {args.trip_id} not found")
            return TripService(self.db).get(trip.id)
        if name == "find_backhaul_candidates":
            return BackhaulService(self.db).candidates(args.trip_id)
        if name == "simulate_vehicle_cancellation":
            return TripService(self.db).simulate_cancellation(args.trip_id, args.reason)
        if name == "explain_cost_allocation":
            trip = TripService(self.db).get(args.trip_id)
            return {
                "trip_code": trip.trip_code,
                "cost_total_inr": trip.estimated_total_cost_inr,
                "allocations": [
                    allocation.model_dump(mode="json") for allocation in trip.allocations
                ],
                "explanation": "Costs are deterministic simulated estimates allocated by shipment weight.",
            }
        raise ConflictError("Tool is not implemented")

    def _record(
        self,
        name: str,
        arguments: dict[str, Any],
        status: str,
        *,
        result: Any = None,
        error: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> ToolCallResult:
        row = AssistantToolCall(
            tool_name=name,
            validated_arguments=arguments,
            status=status,
            result_summary=sanitize_text(
                error if error is not None else "tool executed successfully" if result is not None else "tool failed",
                500,
            ),
        )
        self.db.add(row)
        self.db.commit()
        return ToolCallResult(
            tool_name=name,
            arguments=arguments,
            status=status,
            result=result,
            error=error,
            audit_id=row.id,
        )

    @staticmethod
    def _missing_shipment_fields(extracted: dict[str, Any]) -> list[str]:
        required = [
            "weight_kg",
            "commodity",
            "pickup_name",
            "pickup_lat",
            "pickup_lon",
            "delivery_name",
            "delivery_lat",
            "delivery_lon",
            "earliest_pickup_at",
            "latest_delivery_at",
        ]
        return [field for field in required if extracted.get(field) is None]

    @staticmethod
    def _audit_arguments(name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        if name == "create_shipment_draft":
            return {"fields_provided": sorted(arguments.keys())}
        return arguments
