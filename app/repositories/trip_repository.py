"""Trip repository and helpers for active-shipment locking."""

from __future__ import annotations

from typing import List, Optional, Sequence, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Trip, TripShipment, TripStatus


class TripRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, trip_id: str) -> Optional[Trip]:
        return self.db.get(Trip, trip_id)

    def all_codes(self) -> List[str]:
        return list(self.db.scalars(select(Trip.trip_code)).all())

    def list(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        status: Optional[TripStatus] = None,
        vehicle_id: Optional[str] = None,
        optimisation_run_id: Optional[str] = None,
    ) -> Tuple[List[Trip], int]:
        stmt = select(Trip)
        if status is not None:
            stmt = stmt.where(Trip.status == status.value)
        if vehicle_id:
            stmt = stmt.where(Trip.vehicle_id == vehicle_id)
        if optimisation_run_id:
            stmt = stmt.where(Trip.optimisation_run_id == optimisation_run_id)
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        stmt = stmt.order_by(Trip.created_at.desc()).limit(limit).offset(offset)
        return list(self.db.scalars(stmt).all()), int(total)

    @staticmethod
    def _active_statuses() -> List[str]:
        return [
            TripStatus.PROPOSED.value,
            TripStatus.AWAITING_APPROVAL.value,
            TripStatus.CONFIRMED.value,
        ]

    def list_active(self) -> List[Trip]:
        stmt = select(Trip).where(Trip.status.in_(self._active_statuses()))
        return list(self.db.scalars(stmt).all())

    def shipment_ids_on_active_trips(self) -> set[str]:
        """Shipment ids currently locked to a proposed/awaiting/confirmed trip."""
        active_trip_ids = [t.id for t in self.list_active()]
        if not active_trip_ids:
            return set()
        stmt = select(TripShipment).where(TripShipment.trip_id.in_(active_trip_ids))
        return {link.shipment_id for link in self.db.scalars(stmt).all()}

    def active_trip_for_vehicle(self, vehicle_id: str) -> Optional[Trip]:
        stmt = select(Trip).where(
            Trip.vehicle_id == vehicle_id,
            Trip.status.in_(self._active_statuses()),
        )
        return self.db.scalar(stmt)

    def add(self, trip: Trip) -> Trip:
        self.db.add(trip)
        self.db.flush()
        return trip

    def save(self) -> None:
        self.db.commit()
