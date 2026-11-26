"""Vehicle business operations."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, ValidationAppError
from app.models import Vehicle
from app.models.enums import VEHICLE_STATUS_TRANSITIONS, VehicleStatus
from app.optimisation.compatibility import as_utc
from app.repositories.trip_repository import TripRepository
from app.repositories.vehicle_repository import VehicleRepository
from app.schemas.vehicle import VehicleCreate, VehicleRead, VehicleUpdate
from app.utils.ids import next_reference_code
from app.utils.money import inr_to_paise, paise_to_inr_str


class VehicleService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = VehicleRepository(db)

    def _read(self, vehicle: Vehicle) -> VehicleRead:
        active = TripRepository(self.db).active_trip_for_vehicle(vehicle.id)
        def utc(value: datetime) -> datetime:
            return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)

        return VehicleRead.model_validate(
            {
                **{name: getattr(vehicle, name) for name in (
                    "id", "vehicle_code", "operator_name", "vehicle_type", "capacity_kg",
                    "current_lat", "current_lon", "available_from", "available_until",
                    "max_route_km", "status", "is_synthetic", "created_at", "updated_at",
                )},
                "cost_per_km_inr": paise_to_inr_str(vehicle.cost_per_km_paise),
                "fixed_trip_cost_inr": paise_to_inr_str(vehicle.fixed_trip_cost_paise),
                "cost_per_km_paise": vehicle.cost_per_km_paise,
                "fixed_trip_cost_paise": vehicle.fixed_trip_cost_paise,
                "supported_handling_types": json.loads(vehicle.supported_handling_types),
                "active_trip_id": active.id if active else None,
                "available_from": utc(vehicle.available_from),
                "available_until": utc(vehicle.available_until),
                "created_at": utc(vehicle.created_at),
                "updated_at": utc(vehicle.updated_at),
            }
        )

    def create(self, payload: VehicleCreate) -> VehicleRead:
        data = payload.model_dump()
        data["cost_per_km_paise"] = inr_to_paise(data.pop("cost_per_km_inr"))
        data["fixed_trip_cost_paise"] = inr_to_paise(data.pop("fixed_trip_cost_inr"))
        data["vehicle_type"] = data["vehicle_type"].value
        data["status"] = data["status"].value
        data["supported_handling_types"] = json.dumps(
            [item.value for item in data["supported_handling_types"]]
        )
        data["vehicle_code"] = next_reference_code(self.repository.all_codes(), "VH", width=3)
        vehicle = Vehicle(**data)
        try:
            self.db.add(vehicle)
            self.db.commit()
            self.db.refresh(vehicle)
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Vehicle code already exists") from exc
        return self._read(vehicle)

    def list(self, *, limit: int, offset: int, **filters: Any) -> tuple[list[VehicleRead], int]:
        items, total = self.repository.list(limit=limit, offset=offset, **filters)
        return [self._read(item) for item in items], total

    def get(self, vehicle_id: str) -> VehicleRead:
        vehicle = self.repository.get(vehicle_id)
        if vehicle is None:
            raise NotFoundError(f"Vehicle {vehicle_id} not found")
        return self._read(vehicle)

    def update(self, vehicle_id: str, payload: VehicleUpdate) -> VehicleRead:
        vehicle = self.repository.get(vehicle_id)
        if vehicle is None:
            raise NotFoundError(f"Vehicle {vehicle_id} not found")
        changes = payload.model_dump(exclude_unset=True)
        if not changes:
            raise ValidationAppError("At least one vehicle field must be provided")
        active_trip = TripRepository(self.db).active_trip_for_vehicle(vehicle.id)
        if active_trip is not None:
            raise ConflictError(
                "Vehicle has an active trip; use the trip cancellation workflow before changing it"
            )
        requested_status = changes.get("status")
        if requested_status is not None:
            if requested_status not in VEHICLE_STATUS_TRANSITIONS.get(vehicle.status_enum, set()):
                raise ConflictError(
                    f"Invalid vehicle status transition from {vehicle.status} to {requested_status.value}"
                )
            changes["status"] = requested_status.value
        for key in ("cost_per_km_inr", "fixed_trip_cost_inr"):
            if key in changes:
                value = changes.pop(key)
                changes["cost_per_km_paise" if key == "cost_per_km_inr" else "fixed_trip_cost_paise"] = (
                    inr_to_paise(value) if value is not None else 0
                )
        if "supported_handling_types" in changes and changes["supported_handling_types"] is not None:
            if not changes["supported_handling_types"]:
                raise ValidationAppError("Vehicle must support at least one handling type")
            changes["supported_handling_types"] = json.dumps(
                [item.value for item in changes["supported_handling_types"]]
            )
        for key, value in changes.items():
            setattr(vehicle, key, value)
        if as_utc(vehicle.available_until) <= as_utc(vehicle.available_from):
            raise ValidationAppError("available_until must be after available_from")
        if not -90 <= vehicle.current_lat <= 90 or not -180 <= vehicle.current_lon <= 180:
            raise ValidationAppError("Vehicle coordinates are out of range")
        self.db.commit()
        self.db.refresh(vehicle)
        return self._read(vehicle)
