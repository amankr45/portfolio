"""
Pytest Configuration

Shared fixtures for all tests.
"""

import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

TEST_DATABASE_URL = "sqlite:///./test.db"

os.environ.setdefault(
    "DATABASE_URL",
    TEST_DATABASE_URL,
)
os.environ["SEED_DATABASE_ON_STARTUP"] = "false"

from app.db.base import Base  # noqa: E402
from app.db.session import get_db  # noqa: E402
from app.main import app  # noqa: E402

engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={
        "check_same_thread": False,
    },
)

TestingSessionLocal = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    """
    Create all database tables before the test session
    and remove them after the session completes.
    """

    Base.metadata.drop_all(
        bind=engine,
    )

    Base.metadata.create_all(
        bind=engine,
    )

    yield

    Base.metadata.drop_all(
        bind=engine,
    )


@pytest.fixture()
def db_session() -> Session:
    """
    Provide an isolated database session for each test.
    """

    connection = engine.connect()

    transaction = connection.begin()

    session = TestingSessionLocal(
        bind=connection,
    )

    try:
        yield session

    finally:
        session.close()

        transaction.rollback()

        connection.close()


@pytest.fixture()
def client(
    db_session: Session,
):
    """
    Return a FastAPI TestClient using the test database.
    """

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


pytest_plugins = [
    "tests.fixtures.contact",
]
