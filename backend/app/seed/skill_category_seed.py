"""
Skill Category Seeder

Seeds default skill categories.
"""

import logging

from sqlalchemy.orm import Session

from app.models.skill_category import SkillCategory
from app.repositories.skill_category_repository import SkillCategoryRepository
from app.seed.utils import (
    log_skip,
    log_success,
)
from app.seed_data.skill_categories import SKILL_CATEGORIES

logger = logging.getLogger(__name__)


def seed_skill_categories(db: Session) -> None:
    """
    Seed default skill categories.
    """

    repository = SkillCategoryRepository(db)

    if repository.count() > 0:
        log_skip("Skill categories")
        
        return

        

    categories = [
        SkillCategory(
            name=item["name"],
            display_order=item["display_order"],
        )
        for item in SKILL_CATEGORIES
    ]

    db.add_all(categories)
    db.commit()

    log_success(
        "skill categories",
        len(categories),
    )