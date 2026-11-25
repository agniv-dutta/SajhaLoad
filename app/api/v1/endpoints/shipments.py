"""Shipment CRUD endpoints."""

from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.models.enums import Commodity, HandlingType, RequesterType, ShipmentStatus
from app.schemas.common import Page, PageMeta
from app.schemas.shipment import ShipmentCreate, ShipmentRead, ShipmentUpdate
from app.services.shipment_service import ShipmentService

router = APIRouter()


@router.post("", response_model=ShipmentRead, status_code=status.HTTP_201_CREATED, summary="Create shipment")
def create_shipment(payload: ShipmentCreate, db: Session = Depends(get_db)) -> ShipmentRead:
    return ShipmentService(db).create(payload)


@router.get("", response_model=Page[ShipmentRead], summary="List and filter shipments")
def list_shipments(
    status_filter: ShipmentStatus | None = Query(default=None, alias="status"),
    commodity: Commodity | None = None,
    requester_type: RequesterType | None = None,
    handling_type: HandlingType | None = None,
    pickup_area: str | None = None,
    is_synthetic: bool | None = None,
    pickup_after: datetime | None = Query(default=None, description="Earliest pickup on or after this ISO-8601 timestamp"),
    pickup_before: datetime | None = Query(default=None, description="Earliest pickup on or before this ISO-8601 timestamp"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> Page[ShipmentRead]:
    items, total = ShipmentService(db).list(
        limit=limit,
        offset=offset,
        status=status_filter,
        commodity=commodity,
        requester_type=requester_type,
        handling_type=handling_type,
        pickup_area=pickup_area,
        is_synthetic=is_synthetic,
        pickup_after=pickup_after,
        pickup_before=pickup_before,
    )
    return Page(
        items=items,
        page=PageMeta(total=total, limit=limit, offset=offset, has_more=offset + len(items) < total),
    )


@router.get("/{shipment_id}", response_model=ShipmentRead, summary="Get shipment")
def get_shipment(shipment_id: str, db: Session = Depends(get_db)) -> ShipmentRead:
    return ShipmentService(db).get(shipment_id)


@router.patch("/{shipment_id}", response_model=ShipmentRead, summary="Update shipment")
def update_shipment(
    shipment_id: str, payload: ShipmentUpdate, db: Session = Depends(get_db)
) -> ShipmentRead:
    return ShipmentService(db).update(shipment_id, payload)
