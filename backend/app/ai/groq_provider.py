"""Groq provider with JSON-only bounded responses."""

from __future__ import annotations

import json
from typing import Any

from groq import APIError, Groq

from app.ai.prompts import SYSTEM_PROMPT
from app.core.config import get_settings
from app.core.exceptions import DependencyUnavailableError
from app.core.logging import get_logger

logger = get_logger("ai.groq")


class GroqProvider:
    name = "groq"

    def __init__(self) -> None:
        settings = get_settings()
        if not settings.groq_api_key:
            raise DependencyUnavailableError("GROQ_API_KEY is not configured")
        self.model = settings.groq_model
        self.client = Groq(
            api_key=settings.groq_api_key,
            timeout=settings.llm_timeout_seconds,
            max_retries=settings.llm_max_retries,
        )

    def analyze(
        self,
        message: str,
        language: str,
        facts: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                temperature=0,
                max_tokens=800,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {
                        "role": "user",
                        "content": json.dumps(
                            {
                                "message": message[:4000],
                                "language": language[:16],
                                "backend_facts": facts or {},
                                "allowed_tools": [
                                    "create_shipment_draft",
                                    "list_available_vehicles",
                                    "find_compatible_shipments",
                                    "run_optimisation",
                                    "get_trip_details",
                                    "find_backhaul_candidates",
                                    "simulate_vehicle_cancellation",
                                    "explain_cost_allocation",
                                ],
                            }
                        ),
                    },
                ],
            )
        except APIError as exc:
            status = getattr(exc, "status_code", None)
            logger.warning(
                "Groq request failed model=%s status=%s error=%s: %s",
                self.model,
                status,
                type(exc).__name__,
                str(exc)[:500],
            )
            raise DependencyUnavailableError(
                f"Groq provider request failed for model '{self.model}' "
                f"(HTTP {status}); retry later or use the mock provider"
            ) from exc
        if not response.choices or not response.choices[0].message.content:
            raise DependencyUnavailableError("Groq provider returned an empty response")
        try:
            result = json.loads(response.choices[0].message.content)
        except json.JSONDecodeError as exc:
            raise DependencyUnavailableError("Groq provider returned invalid structured output") from exc
        if not isinstance(result, dict):
            raise DependencyUnavailableError("Groq provider returned an invalid response shape")
        return {
            "reply": str(result.get("reply", ""))[:2000],
            "extracted_fields": result.get("extracted_fields", {}),
            "tool_calls": result.get("tool_calls", []),
        }

    def status(self) -> dict[str, Any]:
        return {
            "provider": self.name,
            "model": self.model,
            "configured": True,
            "healthy": None,
            "detail": "Groq credentials and model configuration are present; no probe request was sent.",
        }
