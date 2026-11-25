"""Assistant (LLM) schemas."""

from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, Field


class AssistantMessageRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    session_id: Optional[str] = Field(default=None, max_length=64)
    language: str = Field(default="en", description="BCP-47-ish language code, e.g. en, hi")
    allow_side_effects: bool = Field(
        default=False,
        description="Must be true for the model to request state-changing tools. "
        "Even then, tools only create drafts/plans - never confirm bookings.",
    )

    model_config = ConfigDict(json_schema_extra={
        "example": {
            "message": "I have 400 kg of onions ready tomorrow morning and need to send them to the mandi.",
            "language": "en",
        }
    })


class ToolCallResult(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]
    status: str
    result: Optional[Any] = None
    error: Optional[str] = None
    audit_id: Optional[str] = None


class AssistantMessageResponse(BaseModel):
    reply: str
    provider: str
    model: Optional[str]
    tool_calls: List[ToolCallResult] = Field(default_factory=list)
    needs_clarification: bool = False
    extracted_fields: Dict[str, Any] = Field(default_factory=dict)
    missing_fields: List[str] = Field(default_factory=list)
    language: str = "en"
    disclaimers: List[str] = Field(
        default_factory=lambda: [
            "Simulated demo assistant. It cannot confirm bookings or invent operational facts.",
            "All prices, distances and capacity values come from deterministic backend code.",
        ]
    )


class ProviderStatus(BaseModel):
    provider: str
    model: Optional[str]
    configured: bool
    healthy: Optional[bool] = None
    detail: str
    fallback: str = "Mock provider is used when Groq is not configured."
