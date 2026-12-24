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

