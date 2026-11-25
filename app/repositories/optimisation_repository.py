"""Optimisation run and cost-allocation repositories."""

from __future__ import annotations

from typing import List, Optional, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import OptimisationRun, ShipmentCostAllocation


class RunRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, run_id: str) -> Optional[OptimisationRun]:
        return self.db.get(OptimisationRun, run_id)

    def all_codes(self) -> List[str]:
        return list(self.db.scalars(select(OptimisationRun.run_code)).all())

    def list(self, *, limit: int = 20, offset: int = 0) -> Tuple[List[OptimisationRun], int]:
        stmt = select(OptimisationRun)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        stmt = stmt.order_by(OptimisationRun.created_at.desc()).limit(limit).offset(offset)
        return list(self.db.scalars(stmt).all()), int(total)

    def add(self, run: OptimisationRun) -> OptimisationRun:
        self.db.add(run)
        self.db.flush()
        return run

    def save(self) -> None:
        self.db.commit()


class AllocationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_trip(self, trip_id: str) -> List[ShipmentCostAllocation]:
        stmt = select(ShipmentCostAllocation).where(ShipmentCostAllocation.trip_id == trip_id)
        return list(self.db.scalars(stmt).all())

    def replace_for_trip(self, trip_id: str, allocations: List[ShipmentCostAllocation]) -> None:
        for row in self.list_for_trip(trip_id):
            self.db.delete(row)
        self.db.flush()
        for row in allocations:
            self.db.add(row)
        self.db.flush()

    def save(self) -> None:
        self.db.commit()
