"""Liveness and dependency health."""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.common import OkResponse

router = APIRouter()


@router.get("/health", response_model=dict, summary="Check API and database health")
def health(db: Session = Depends(get_db)) -> dict:
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "database": "ok",
        "synthetic_data_only": True,
    }
