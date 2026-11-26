"""Trip endpoints."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.common import Page, PageMeta
from app.schemas.trip import (
    BackhaulResponse,
    SimulateCancellationResponse,
    TripActionRequest,
    TripActionResponse,
    TripDetail,
)
from app.services.backhaul_service import BackhaulService
from app.services.trip_service import TripService

router = APIRouter()


@router.get("", response_model=Page[TripDetail], summary="List trips")
def list_trips(
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> Page[TripDetail]:
    items, total = TripService(db).list(limit=limit, offset=offset, status=status_filter)
    return Page(
        items=items,
        page=PageMeta(total=total, limit=limit, offset=offset, has_more=offset + len(items) < total),
    )


@router.get("/{trip_id}", response_model=TripDetail, summary="Get trip detail and stops")
def get_trip(trip_id: str, db: Session = Depends(get_db)) -> TripDetail:
    return TripService(db).get(trip_id)


@router.post("/{trip_id}/approve", response_model=TripActionResponse, summary="Approve a proposed trip")
def approve_trip(trip_id: str, db: Session = Depends(get_db)) -> TripActionResponse:
    return TripService(db).approve(trip_id)


@router.post("/{trip_id}/cancel", response_model=TripActionResponse, summary="Cancel a trip")
def cancel_trip(
    trip_id: str,
    payload: TripActionRequest | None = None,
    db: Session = Depends(get_db),
) -> TripActionResponse:
    return TripService(db).cancel(trip_id, payload.reason if payload else None)


@router.post(
    "/{trip_id}/simulate-cancellation",
    response_model=SimulateCancellationResponse,
    summary="Simulate transporter cancellation and re-plan",
)
def simulate_cancellation(
    trip_id: str,
    payload: TripActionRequest | None = None,
    db: Session = Depends(get_db),
) -> SimulateCancellationResponse:
    return TripService(db).simulate_cancellation(
        trip_id, payload.reason if payload else None
    )


@router.get(
    "/{trip_id}/backhaul/candidates",
    response_model=BackhaulResponse,
    summary="Find possible return loads without attaching them",
)
def trip_backhaul_candidates(trip_id: str, db: Session = Depends(get_db)) -> BackhaulResponse:
    return BackhaulService(db).candidates(trip_id)
