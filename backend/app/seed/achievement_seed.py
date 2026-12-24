"""
Achievement Seeder

Seeds default achievements.
"""

import logging

from sqlalchemy.orm import Session

from app.models.achievement import Achievement
from app.repositories.achievement_repository import (
    AchievementRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
    parse_seed_date,
)
from app.seed_data.achievements import (
    ACHIEVEMENTS,
)

logger = logging.getLogger(__name__)


def seed_achievements(
    db: Session,
) -> None:
    """
    Seed default achievements.
    """

    repository = AchievementRepository(db)

    if repository.count() > 0:
        log_skip("Achievements")
        return

    achievements = [
        Achievement(
            title=item["title"],
            description=item["description"],
            issuer=item["issuer"],
            achievement_date=parse_seed_date(item["achievement_date"]),
            image_url=item["image_url"],
            featured=item["featured"],
            display_order=item["display_order"],
        )
        for item in ACHIEVEMENTS
    ]

    db.add_all(achievements)
    db.commit()

    log_success(
        "achievements",
        len(achievements),
    )