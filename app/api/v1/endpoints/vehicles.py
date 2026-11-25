"""Vehicle CRUD endpoints."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.models.enums import HandlingType, VehicleStatus, VehicleType
from app.schemas.common import Page, PageMeta
from app.schemas.vehicle import VehicleCreate, VehicleRead, VehicleUpdate
from app.services.vehicle_service import VehicleService

router = APIRouter()


@router.post("", response_model=VehicleRead, status_code=status.HTTP_201_CREATED, summary="Create vehicle")
def create_vehicle(payload: VehicleCreate, db: Session = Depends(get_db)) -> VehicleRead:
    return VehicleService(db).create(payload)


@router.get("", response_model=Page[VehicleRead], summary="List and filter vehicles")
def list_vehicles(
    status_filter: VehicleStatus | None = Query(default=None, alias="status"),
    vehicle_type: VehicleType | None = None,
    handling_type: HandlingType | None = None,
    is_synthetic: bool | None = None,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> Page[VehicleRead]:
    items, total = VehicleService(db).list(
        limit=limit,
        offset=offset,
        status=status_filter,
        vehicle_type=vehicle_type,
        handling_type=handling_type,
        is_synthetic=is_synthetic,
    )
    return Page(
        items=items,
        page=PageMeta(total=total, limit=limit, offset=offset, has_more=offset + len(items) < total),
    )


@router.get("/{vehicle_id}", response_model=VehicleRead, summary="Get vehicle")
def get_vehicle(vehicle_id: str, db: Session = Depends(get_db)) -> VehicleRead:
    return VehicleService(db).get(vehicle_id)


@router.patch("/{vehicle_id}", response_model=VehicleRead, summary="Update vehicle")
def update_vehicle(
    vehicle_id: str, payload: VehicleUpdate, db: Session = Depends(get_db)
) -> VehicleRead:
    return VehicleService(db).update(vehicle_id, payload)
