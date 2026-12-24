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
from app.repositories.base_repository import BaseRepository


SKILL_CATEGORY_LOAD_OPTIONS = (
    selectinload(SkillCategory.skills),
)


class SkillCategoryRepository(
    BaseRepository[SkillCategory],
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

    def find_all_ordered(
        self,
    ) -> list[SkillCategory]:
        """
        Return all categories ordered by display order.
        """

        stmt = (
            select(SkillCategory)
            .options(
                *SKILL_CATEGORY_LOAD_OPTIONS,
            )
            .order_by(
                SkillCategory.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def exists_by_id(
        self,
        category_id: int,
    ) -> bool:
        """
        Return whether a category with the given id exists.
        """

        stmt = (
            select(SkillCategory.id)
            .where(
                SkillCategory.id == category_id,
            )
        )

        return (
            self.db.execute(
                stmt,
            ).scalar_one_or_none()
            is not None
        )

    def find_by_id(
        self,
        category_id: int,
    ) -> SkillCategory | None:
        """
        Find category by id.
        """

        stmt = (
            select(SkillCategory)
            .options(
                *SKILL_CATEGORY_LOAD_OPTIONS,
            )
            .where(
                SkillCategory.id == category_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()