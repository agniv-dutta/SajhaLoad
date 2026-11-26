"""Vehicle repository."""

from __future__ import annotations

from typing import List, Optional, Sequence, Tuple

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Vehicle, VehicleStatus


class VehicleRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self, vehicle_id: str) -> Optional[Vehicle]:
        return self.db.get(Vehicle, vehicle_id)

    def get_by_code(self, vehicle_code: str) -> Optional[Vehicle]:
        return self.db.scalar(select(Vehicle).where(Vehicle.vehicle_code == vehicle_code))

    def all_codes(self) -> List[str]:
        return list(self.db.scalars(select(Vehicle.vehicle_code)).all())

    def list(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        status: Optional[VehicleStatus] = None,
        vehicle_type: Optional[str] = None,
        handling_type: Optional[str] = None,
        is_synthetic: Optional[bool] = None,
    ) -> Tuple[List[Vehicle], int]:
        stmt = select(Vehicle)
        if status is not None:
            stmt = stmt.where(Vehicle.status == status.value)
        if vehicle_type is not None:
            stmt = stmt.where(Vehicle.vehicle_type == vehicle_type)
        if is_synthetic is not None:
            stmt = stmt.where(Vehicle.is_synthetic.is_(is_synthetic))
        if handling_type:
            stmt = stmt.where(Vehicle.supported_handling_types.like(f'%"{handling_type}"%'))
        total = self.db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
        stmt = stmt.order_by(Vehicle.vehicle_code.asc()).limit(limit).offset(offset)
        return list(self.db.scalars(stmt).all()), int(total)

    def list_available(self) -> List[Vehicle]:
        stmt = select(Vehicle).where(Vehicle.status == VehicleStatus.AVAILABLE.value)
        return list(self.db.scalars(stmt).all())

    def list_by_ids(self, vehicle_ids: Sequence[str]) -> List[Vehicle]:
        stmt = select(Vehicle).where(Vehicle.id.in_(list(vehicle_ids)))
        return list(self.db.scalars(stmt).all())

    def add(self, vehicle: Vehicle) -> Vehicle:
        self.db.add(vehicle)
        self.db.flush()
        return vehicle

    def save(self) -> None:
        self.db.commit()
