"""
Skill Seeder

Seeds default skills.
"""

import logging

from sqlalchemy.orm import Session

from app.models.skill import Skill
from app.repositories.skill_category_repository import SkillCategoryRepository
from app.repositories.skill_repository import SkillRepository
from app.seed.utils import (
    log_skip,
    log_success,
)
from app.seed_data.skills import SKILLS


logger = logging.getLogger(__name__)


def seed_skills(db: Session) -> None:
    """
    Seed default skills.
    """

    skill_repository = SkillRepository(db)
    category_repository = SkillCategoryRepository(db)

    if skill_repository.count() > 0:
        log_skip("Skills")
        return

    categories = {
        category.name: category
        for category in category_repository.find_all()
    }

    skills = []

    for item in SKILLS:
        category = categories.get(item["category"])

        if category is None:
            logger.warning(
                "Category '%s' not found. Skipping skill '%s'.",
                item["category"],
                item["name"],
            )
            continue

        skills.append(
            Skill(
                name=item["name"],
                proficiency=item["proficiency"],
                icon=item["icon"],
                display_order=item["display_order"],
                category=category,
            )
        )

    db.add_all(skills)
    db.commit()

    log_success(
        "skills",
        len(skills),
    )