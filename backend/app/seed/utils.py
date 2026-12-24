"""
Seed utility functions.
"""

import logging

logger = logging.getLogger(__name__)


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
