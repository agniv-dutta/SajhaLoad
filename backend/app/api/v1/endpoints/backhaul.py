"""Backhaul candidate endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.trip import BackhaulResponse
from app.services.backhaul_service import BackhaulService

router = APIRouter()


@router.get(
    "/backhaul/candidates/{trip_id}",
    response_model=BackhaulResponse,
    summary="Find possible return loads without attaching them",
)
def backhaul_candidates(trip_id: str, db: Session = Depends(get_db)) -> BackhaulResponse:
    return BackhaulService(db).candidates(trip_id)
