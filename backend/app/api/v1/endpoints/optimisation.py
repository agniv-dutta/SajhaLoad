"""Optimisation and comparison endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.optimisation import ComparisonRead, OptimisationRunRead, OptimisationRunRequest
from app.services.optimisation_service import OptimisationService

router = APIRouter()


@router.post(
    "/run",
    response_model=OptimisationRunRead,
    status_code=status.HTTP_201_CREATED,
    summary="Run deterministic shipment optimisation",
)
def run_optimisation(
    payload: OptimisationRunRequest, db: Session = Depends(get_db)
) -> OptimisationRunRead:
    return OptimisationService(db).run(payload)


@router.get("/runs/{run_id}", response_model=OptimisationRunRead, summary="Retrieve optimisation run")
def get_run(run_id: str, db: Session = Depends(get_db)) -> OptimisationRunRead:
    return OptimisationService(db).get(run_id)


@router.get(
    "/runs/{run_id}/comparison",
    response_model=ComparisonRead,
    summary="Compare optimiser with deterministic baselines",
)
def get_comparison(run_id: str, db: Session = Depends(get_db)) -> ComparisonRead:
    return OptimisationService(db).comparison(run_id)
