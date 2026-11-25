"""Shared schema primitives: error envelope, pagination, money helpers."""

from __future__ import annotations

from typing import Any, Generic, List, Optional, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ErrorDetail(BaseModel):
    """Machine-readable error envelope component."""

    code: str = Field(examples=["not_found"])
    message: str = Field(examples=["Shipment SH-0001 not found"])
    details: Optional[Any] = None


class ErrorResponse(BaseModel):
    error: ErrorDetail


class PageMeta(BaseModel):
    total: int
    limit: int
    offset: int
    has_more: bool


class Page(BaseModel, Generic[T]):
    items: List[T]
    page: PageMeta


class MoneyBreakdown(BaseModel):
    """Money values are integer paise (1 INR = 100 paise)."""

    base_cost_paise: int = Field(ge=0)
    distance_cost_paise: int = Field(ge=0)
    handling_surcharge_paise: int = Field(ge=0)
    total_cost_paise: int = Field(ge=0)
    total_cost_inr: str = Field(description="Decimal INR string, informational only")


class OkResponse(BaseModel):
    status: str = "ok"
    message: Optional[str] = None
