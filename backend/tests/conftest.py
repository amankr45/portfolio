"""
Pytest Configuration

Shared fixtures for all tests.
"""

import os

import bcrypt
import pytest

from fastapi.testclient import TestClient

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

TEST_DATABASE_URL = "sqlite:///./test.db"
TEST_JWT_SECRET_KEY = "test-only-jwt-secret-key-at-least-32-bytes-long"
TEST_ADMIN_USERNAME = "testadmin"
TEST_ADMIN_PASSWORD = "test-admin-password-123!"
TEST_ADMIN_PASSWORD_HASH = bcrypt.hashpw(
    TEST_ADMIN_PASSWORD.encode("utf-8"),
    bcrypt.gensalt(rounds=4),
).decode("utf-8")

os.environ.setdefault(
    "DATABASE_URL",
    TEST_DATABASE_URL,
)
os.environ["SEED_DATABASE_ON_STARTUP"] = "false"
os.environ.setdefault(
    "JWT_SECRET_KEY",
    TEST_JWT_SECRET_KEY,
)
os.environ.setdefault(
    "ADMIN_USERNAME",
    TEST_ADMIN_USERNAME,
)
os.environ.setdefault(
    "ADMIN_PASSWORD_HASH",
    TEST_ADMIN_PASSWORD_HASH,
)

from app.core.security import create_access_token
from app.db.base import Base
from app.db.session import get_db
from app.main import app


engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={
        "check_same_thread": False,
    },
)

TestingSessionLocal = sessionmaker(
    bind=engine,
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
def admin_credentials() -> dict[str, str]:
    """
    Return test administrator login credentials.
    """

    return {
        "username": TEST_ADMIN_USERNAME,
        "password": TEST_ADMIN_PASSWORD,
    }


@pytest.fixture()
def unauthenticated_client(
    db_session: Session,
):
    """
    Return an authenticated FastAPI TestClient using the test database.
    """

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    token = create_access_token(subject="admin")

    with TestClient(
        app,
        headers={"Authorization": f"Bearer {token}"},
    ) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture()
def unauthenticated_client(
    db_session: Session,
):
    """
    Return an unauthenticated FastAPI TestClient using the test database.
    """

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()


@pytest.fixture()
def client(
    db_session: Session,
):
    """
    Return an authenticated admin FastAPI TestClient using the test database.
    """

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    token, _ = create_access_token(subject=TEST_ADMIN_USERNAME)

    with TestClient(
        app,
        headers={"Authorization": f"Bearer {token}"},
    ) as test_client:
        yield test_client

    app.dependency_overrides.clear()


pytest_plugins = [
    "tests.fixtures.contact",
]
