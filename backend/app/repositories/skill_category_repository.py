"""
Skill Category Repository

Database operations for Skill Category.
"""

from sqlalchemy import select
from sqlalchemy.orm import (
    Session,
    selectinload,
)

from app.models.skill_category import SkillCategory
from app.repositories.base_repository import OrderedRepository


SKILL_CATEGORY_LOAD_OPTIONS = (
    selectinload(SkillCategory.skills),
)


class SkillCategoryRepository(
    OrderedRepository[SkillCategory],
):
    """
    Repository for Skill Category.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            SkillCategory,
            load_options=SKILL_CATEGORY_LOAD_OPTIONS,
        )

    def count(
        self,
    ) -> int:
        """
        Return total number of skill categories.
        """

        return self.db.query(
            SkillCategory,
        ).count()

    def find_by_name(
        self,
        name: str,
    ) -> SkillCategory | None:
        """
        Find category by name.
        """

        stmt = (
            select(SkillCategory)
            .where(
                SkillCategory.name == name,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()