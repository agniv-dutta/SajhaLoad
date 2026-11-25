"""Natural-language assistant endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.schemas.assistant import (
    AssistantMessageRequest,
    AssistantMessageResponse,
    ProviderStatus,
)
from app.services.assistant_service import AssistantService

router = APIRouter()


@router.post("/message", response_model=AssistantMessageResponse, summary="Ask the logistics assistant")
def assistant_message(
    payload: AssistantMessageRequest, db: Session = Depends(get_db)
) -> AssistantMessageResponse:
    return AssistantService(db).message(payload)


@router.get("/status", response_model=ProviderStatus, summary="Show active assistant provider")
def assistant_status(db: Session = Depends(get_db)) -> ProviderStatus:
    return AssistantService(db).status()
