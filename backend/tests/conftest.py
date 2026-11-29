from __future__ import annotations

import os

os.environ.setdefault("DATABASE_URL", "sqlite:///./data/test_sajhaload.db")
os.environ.setdefault("LLM_PROVIDER", "mock")
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("ALLOW_DESTRUCTIVE_SEED", "true")

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_db
from app.core.database import Base, SessionLocal, engine
from app.main import app


@pytest.fixture(scope="session", autouse=True)
def create_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    database_path = "data/test_sajhaload.db"
    if os.path.exists(database_path):
        os.remove(database_path)


@pytest.fixture(autouse=True)
def clear_tables(create_database):
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
        session.rollback()
    finally:
        session.close()


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client
