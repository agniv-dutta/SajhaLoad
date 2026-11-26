"""Shipment business operations."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ConflictError, NotFoundError, ValidationAppError
from app.models import Shipment, ShipmentStatus
from app.models.enums import SHIPMENT_STATUS_TRANSITIONS
from app.optimisation.compatibility import as_utc
from app.repositories.shipment_repository import ShipmentRepository
from app.repositories.trip_repository import TripRepository
from app.schemas.shipment import ShipmentCreate, ShipmentRead, ShipmentUpdate
from app.utils.ids import next_reference_code
from app.utils.money import inr_to_paise, paise_to_inr_str


class ShipmentService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repository = ShipmentRepository(db)

    @staticmethod
    def _read(shipment: Shipment) -> ShipmentRead:
        def utc(value: datetime) -> datetime:
            return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)

        return ShipmentRead.model_validate(
            {
                **{name: getattr(shipment, name) for name in (
                    "id", "reference_code", "requester_name", "requester_type", "commodity",
                    "weight_kg", "pickup_name", "pickup_lat", "pickup_lon", "delivery_name",
                    "delivery_lat", "delivery_lon", "earliest_pickup_at", "latest_delivery_at",
                    "handling_type", "max_detour_km", "status", "is_synthetic", "notes",
                    "created_at", "updated_at", "active_trip_id",
                )},
                "max_cost_inr": (
                    paise_to_inr_str(shipment.max_cost_paise)
                    if shipment.max_cost_paise is not None else None
                ),
                "max_cost_paise": shipment.max_cost_paise,
                "earliest_pickup_at": utc(shipment.earliest_pickup_at),
                "latest_delivery_at": utc(shipment.latest_delivery_at),
                "created_at": utc(shipment.created_at),
                "updated_at": utc(shipment.updated_at),
            }
        )

    def create(self, payload: ShipmentCreate) -> ShipmentRead:
        data = payload.model_dump()
        max_cost = data.pop("max_cost_inr")
        data["max_cost_paise"] = inr_to_paise(max_cost) if max_cost is not None else None
        data["requester_type"] = data["requester_type"].value
        data["commodity"] = data["commodity"].value
        data["handling_type"] = data["handling_type"].value
        data["status"] = data["status"].value
        data["reference_code"] = next_reference_code(self.repository.all_reference_codes(), "SH")
        shipment = Shipment(**data)
        try:
            self.db.add(shipment)
            self.db.commit()
            self.db.refresh(shipment)
        except IntegrityError as exc:
            self.db.rollback()
            raise ConflictError("Shipment reference already exists") from exc
        return self._read(shipment)

    def list(self, *, limit: int, offset: int, **filters: Any) -> tuple[list[ShipmentRead], int]:
        for field in ("pickup_after", "pickup_before"):
            if filters.get(field) is not None:
                filters[field] = as_utc(filters[field]).replace(tzinfo=None)
        items, total = self.repository.list(limit=limit, offset=offset, **filters)
        return [self._read(item) for item in items], total

    def get(self, shipment_id: str) -> ShipmentRead:
        shipment = self.repository.get(shipment_id)
        if shipment is None:
            raise NotFoundError(f"Shipment {shipment_id} not found")
        return self._read(shipment)

    def update(self, shipment_id: str, payload: ShipmentUpdate) -> ShipmentRead:
        shipment = self.repository.get(shipment_id)
        if shipment is None:
            raise NotFoundError(f"Shipment {shipment_id} not found")
        changes = payload.model_dump(exclude_unset=True)
        if not changes:
            raise ValidationAppError("At least one shipment field must be provided")
        locked = TripRepository(self.db).shipment_ids_on_active_trips()
        if shipment_id in locked and any(key != "status" for key in changes):
            raise ConflictError("Shipment on an active trip cannot be modified")
        if shipment_id in locked:
            raise ConflictError("Shipment on an active trip cannot change status")
        requested_status = changes.get("status")
        if requested_status is not None:
            if requested_status not in SHIPMENT_STATUS_TRANSITIONS.get(shipment.status_enum, set()):
                raise ConflictError(
                    f"Invalid shipment status transition from {shipment.status} to {requested_status.value}"
                )
            changes["status"] = requested_status.value
        if "max_cost_inr" in changes:
            value = changes.pop("max_cost_inr")
            changes["max_cost_paise"] = inr_to_paise(value) if value is not None else None
        for key in ("handling_type",):
            if key in changes and changes[key] is not None:
                changes[key] = changes[key].value
        for key, value in changes.items():
            setattr(shipment, key, value)
        if not -90 <= shipment.pickup_lat <= 90 or not -180 <= shipment.pickup_lon <= 180:
            raise ValidationAppError("Pickup coordinates are out of range")
        if not -90 <= shipment.delivery_lat <= 90 or not -180 <= shipment.delivery_lon <= 180:
            raise ValidationAppError("Delivery coordinates are out of range")
        self._validate_combined_window(shipment)
        self.db.commit()
        self.db.refresh(shipment)
        return self._read(shipment)

    @staticmethod
    def _validate_combined_window(shipment: Shipment) -> None:
        if as_utc(shipment.latest_delivery_at) <= as_utc(shipment.earliest_pickup_at):
            raise ValidationAppError("latest_delivery_at must be after earliest_pickup_at")
