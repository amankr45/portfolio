"""
Application startup tasks.
"""

from app.db.session import SessionLocal
from app.seed.seed import seed_database


def run_startup_tasks() -> None:
    """
    Execute all application startup tasks.
    """

    db = SessionLocal()

    try:
        seed_database(db)
    finally:
        db.close()
