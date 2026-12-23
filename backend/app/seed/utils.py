"""
Seed utility functions.
"""

from datetime import date
import logging

logger = logging.getLogger(__name__)


def parse_seed_date(value: date | str | None) -> date | None:
    """
    Convert ISO date strings in seed data into Python date objects.
    """

    if isinstance(value, str):
        return date.fromisoformat(value)
    return value


def log_skip(seed_name: str) -> None:
    """
    Log that a seeder was skipped.
    """

    logger.info("%s already seeded. Skipping...", seed_name)


def log_success(seed_name: str, count: int) -> None:
    """
    Log successful seeding.
    """

    logger.info(
        "Seeded %s %s.",
        count,
        seed_name,
    )