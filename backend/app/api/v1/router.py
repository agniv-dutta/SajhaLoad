"""Versioned API router."""

from fastapi import APIRouter

from app.api.v1.endpoints import assistant, backhaul, demo, health, optimisation, shipments, trips, vehicles

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router, tags=["health"])
api_router.include_router(demo.router, prefix="/demo", tags=["demo"])
api_router.include_router(shipments.router, prefix="/shipments", tags=["shipments"])
api_router.include_router(vehicles.router, prefix="/vehicles", tags=["vehicles"])
api_router.include_router(optimisation.router, prefix="/optimisation", tags=["optimisation"])
api_router.include_router(trips.router, prefix="/trips", tags=["trips"])
api_router.include_router(assistant.router, prefix="/assistant", tags=["assistant"])
api_router.include_router(backhaul.router, tags=["backhaul"])
