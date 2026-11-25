"""Synthetic dataset endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.demo import DemoSummary, SeedRequest, SeedResponse
from app.services.demo_data_service import DemoDataService

router = APIRouter()


@router.post("/seed", response_model=SeedResponse, summary="Generate synthetic demo data")
def seed_demo(payload: SeedRequest, db: Session = Depends(get_db)) -> SeedResponse:
    return DemoDataService(db).seed(payload)


@router.get("/summary", response_model=DemoSummary, summary="Summarize synthetic demo data")
def demo_summary(db: Session = Depends(get_db)) -> DemoSummary:
    return DemoDataService(db).summary()
