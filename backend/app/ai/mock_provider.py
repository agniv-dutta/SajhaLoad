"""Deterministic local mock provider; no network or API key required."""

from __future__ import annotations

import re
from typing import Any


class MockProvider:
    name = "mock"
    model = "deterministic-mock"

    def analyze(
        self, message: str, language: str, facts: dict[str, Any] | None = None
    ) -> dict[str, Any]:
        text = message.strip()
        lowered = text.lower()
        weight_match = re.search(r"\b(\d+(?:\.\d+)?)\s*(?:kg|kilograms?)\b", lowered)
        commodity_map = {
            "onion": "ONIONS",
            "tomato": "TOMATOES",
            "potato": "POTATOES",
            "grain": "GRAINS",
            "spice": "SPICES",
        }
        commodity = next((value for word, value in commodity_map.items() if word in lowered), None)
        extracted: dict[str, Any] = {}
        if weight_match:
            extracted["weight_kg"] = float(weight_match.group(1))
        if commodity:
            extracted["commodity"] = commodity
        route_match = re.search(r"\bfrom\s+(.+?)\s+to\s+(.+?)(?:[.!?]|$)", text, re.IGNORECASE)
        if route_match:
            extracted["pickup_name"] = route_match.group(1).strip()
            extracted["delivery_name"] = route_match.group(2).strip()

        calls = []
        if any(phrase in lowered for phrase in ("available vehicles", "list vehicles", "show vehicles")):
            calls.append({"name": "list_available_vehicles", "arguments": {}})
        elif "optimis" in lowered or "plan trips" in lowered or "make a plan" in lowered:
            calls.append({"name": "run_optimisation", "arguments": {"shipment_scope": "AVAILABLE"}})
        elif "backhaul" in lowered or "return load" in lowered:
            calls.append({"name": "find_backhaul_candidates", "arguments": {}})
        elif "explain" in lowered:
            trip_match = re.search(
                r"\b([0-9a-f]{8}-[0-9a-f-]{27,}|TR-\d{3,})\b",
                text,
                re.IGNORECASE,
            )
            if trip_match:
                calls.append(
                    {
                        "name": "get_trip_details",
                        "arguments": {"trip_id": trip_match.group(1)},
                    }
                )
        reply = (
            "I can help with a draft shipment, a simulated plan, or an explanation. "
            "I cannot confirm bookings."
        )
        if facts:
            trip = facts.get("trip")
            run = facts.get("run")
            if isinstance(trip, dict):
                reply = (
                    f"Trip {trip.get('trip_code')} is {trip.get('status')} with "
                    f"{len(trip.get('shipment_ids', []))} shipment(s). Its simulated "
                    f"estimated cost is INR {trip.get('estimated_total_cost_inr')}; "
                    f"human approval required: {trip.get('requires_human_approval')}."
                )
            elif isinstance(run, dict):
                metrics = run.get("metrics", {})
                reply = (
                    f"Run {run.get('run_code')} returned {metrics.get('trip_count', 0)} "
                    f"proposed trip(s), {metrics.get('unassigned_count', 0)} unassigned "
                    f"shipment(s), and a simulated total cost of INR "
                    f"{metrics.get('total_cost_inr', '0.00')}."
                )
        return {
            "reply": reply,
            "extracted_fields": extracted,
            "tool_calls": calls,
        }

    def status(self) -> dict[str, Any]:
        return {
            "provider": self.name,
            "model": self.model,
            "configured": True,
            "healthy": True,
            "detail": "Deterministic local mock provider is ready.",
        }
