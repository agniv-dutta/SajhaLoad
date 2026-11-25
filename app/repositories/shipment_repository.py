"""Shipment repository."""

from __future__ import annotations

from datetime import datetime
from typing import Any, List, Optional, Sequence, Tuple

from sqlalchemy import Select, func, select
from sqlalchemy.orm import Session

from app.models import Shipment, ShipmentStatus


class ShipmentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, shipment_id: str) -> Optional[Shipment]:
        return self.db.get(Shipment, shipment_id)

    def get_by_reference(self, reference_code: str) -> Optional[Shipment]:
        return self.db.scalar(select(Shipment).where(Shipment.reference_code == reference_code))

    def all_reference_codes(self) -> List[str]:
        return list(self.db.scalars(select(Shipment.reference_code)).all())

    def _base_query(
        self,
        *,
        status: Optional[ShipmentStatus] = None,
        commodity: Optional[str] = None,
        requester_type: Optional[str] = None,
        handling_type: Optional[str] = None,
        pickup_area: Optional[str] = None,
        is_synthetic: Optional[bool] = None,
        pickup_after: Optional[datetime] = None,
        pickup_before: Optional[datetime] = None,
    ) -> Select[Tuple[Shipment]]:
        stmt = select(Shipment)
        if status is not None:
            stmt = stmt.where(Shipment.status == status.value)
        if commodity is not None:
            stmt = stmt.where(Shipment.commodity == commodity)
        if requester_type is not None:
            stmt = stmt.where(Shipment.requester_type == requester_type)
        if handling_type is not None:
            stmt = stmt.where(Shipment.handling_type == handling_type)
        if pickup_area:
            stmt = stmt.where(Shipment.pickup_name.ilike(f"%{pickup_area}%"))
        if is_synthetic is not None:
            stmt = stmt.where(Shipment.is_synthetic.is_(is_synthetic))
        if pickup_after is not None:
            stmt = stmt.where(Shipment.earliest_pickup_at >= pickup_after)
        if pickup_before is not None:
            stmt = stmt.where(Shipment.earliest_pickup_at <= pickup_before)
        return stmt

    def list(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        order_by: str = "created_at",
        **filters: Any,
    ) -> Tuple[List[Shipment], int]:
        stmt = self._base_query(**filters)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        stmt = stmt.order_by(getattr(Shipment, order_by).asc()).limit(limit).offset(offset)
        items = list(self.db.scalars(stmt).all())
        return items, int(total)

    def list_by_status(self, statuses: Sequence[ShipmentStatus]) -> List[Shipment]:
        stmt = select(Shipment).where(Shipment.status.in_([s.value for s in statuses]))
        return list(self.db.scalars(stmt).all())

    def list_available(self) -> List[Shipment]:
        return self.list_by_status([ShipmentStatus.AVAILABLE])

    def add(self, shipment: Shipment) -> Shipment:
        self.db.add(shipment)
        self.db.flush()
        return shipment

    def save(self) -> None:
        self.db.commit()
