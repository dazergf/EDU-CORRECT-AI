"""Pytest fixtures for API tests."""

from __future__ import annotations

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from backend.api.main import app
from backend.database.config import get_db
from backend.database.models import Base

SQLITE_URL = "sqlite:///./test.db"

engine = create_engine(SQLITE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


@pytest.fixture(autouse=True)
def reset_db() -> Generator[None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def db_session() -> Generator[Session]:
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient]:
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_headers(client: TestClient) -> dict[str, str]:
    institution = client.post(
        "/auth/register/teacher",
        json={
            "full_name": "Bootstrap Teacher",
            "email": "bootstrap@example.com",
            "password": "secret123",
            "institution_name": "Bootstrap Institution",
            "staff_no": "BOOT-1",
        },
    ).json()
    institution_id = institution["institution_id"]

    client.post(
        "/auth/register/admin",
        json={
            "full_name": "Admin User",
            "email": "admin@example.com",
            "password": "secret123",
            "institution_id": institution_id,
        },
    )
    login = client.post(
        "/auth/login",
        data={"username": "admin@example.com", "password": "secret123"},
    )
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def pytest_sessionfinish(session, exitstatus) -> None:
    import os

    if os.path.exists("test.db"):
        os.remove("test.db")
