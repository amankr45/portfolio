"""
Application Configuration

Loads environment variables and provides
application-wide configuration.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

# ==========================================================
# Load .env
# ==========================================================

BASE_DIR = Path(__file__).resolve().parent.parent.parent

load_dotenv(BASE_DIR / ".env")

# ==========================================================
# Application
# ==========================================================

APP_NAME = "Aman Kumar Portfolio API"

APP_VERSION = "1.0.0"

DEBUG = os.getenv("DEBUG", "False").lower() == "true"

SEED_DATABASE_ON_STARTUP = (
    os.getenv("SEED_DATABASE_ON_STARTUP", "True").lower() == "true"
)

DEFAULT_PUBLIC_SITE_URL = "http://localhost:5173"

PUBLIC_SITE_URL = (
    os.getenv("PUBLIC_SITE_URL", DEFAULT_PUBLIC_SITE_URL).strip().rstrip("/")
    or DEFAULT_PUBLIC_SITE_URL
)


def get_public_site_url() -> str:
    """
    Return the configured public frontend base URL without a trailing slash.
    """

    value = os.getenv("PUBLIC_SITE_URL", PUBLIC_SITE_URL).strip().rstrip("/")
    return value or DEFAULT_PUBLIC_SITE_URL

# ==========================================================
# PostgreSQL
# ==========================================================

POSTGRES_HOST = os.getenv("POSTGRES_HOST")

POSTGRES_PORT = os.getenv("POSTGRES_PORT")

POSTGRES_DB = os.getenv("POSTGRES_DB")

POSTGRES_USER = os.getenv("POSTGRES_USER")

POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD")

DATABASE_URL = os.getenv("DATABASE_URL")

# ==========================================================
# Authentication & JWT
# ==========================================================

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")

ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")

JWT_SECRET_KEY = os.getenv(
    "JWT_SECRET_KEY",
    "portfolio-dev-secret-key-change-in-production",
)

JWT_ALGORITHM = "HS256"

JWT_EXPIRE_MINUTES = int(
    os.getenv("JWT_EXPIRE_MINUTES", "1440")
)

DEFAULT_JWT_ACCESS_TOKEN_EXPIRE_MINUTES = 30


def get_jwt_secret_key() -> str | None:
    """
    Return the JWT signing secret from environment variables.
    Returns None when unset or blank so authentication fails closed.
    """

    value = os.getenv("JWT_SECRET_KEY", "").strip()
    return value or None


def get_admin_username() -> str | None:
    """
    Return the configured administrator username from environment variables.
    Returns None when unset or blank so authentication fails closed.
    """

    value = os.getenv("ADMIN_USERNAME", "").strip()
    return value or None


def get_admin_password_hash() -> str | None:
    """
    Return the configured administrator bcrypt password hash from environment variables.
    Returns None when unset or blank so authentication fails closed.
    """

    value = os.getenv("ADMIN_PASSWORD_HASH", "").strip()
    return value or None


def get_jwt_access_token_expire_minutes() -> int:
    """
    Return the JWT access token lifetime in minutes.
    """

    raw_value = os.getenv(
        "JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
        str(DEFAULT_JWT_ACCESS_TOKEN_EXPIRE_MINUTES),
    ).strip()

    try:
        minutes = int(raw_value)
    except ValueError as exc:
        raise RuntimeError(
            "JWT_ACCESS_TOKEN_EXPIRE_MINUTES must be a positive integer",
        ) from exc

    if minutes <= 0:
        raise RuntimeError(
            "JWT_ACCESS_TOKEN_EXPIRE_MINUTES must be a positive integer",
        )

    return minutes

