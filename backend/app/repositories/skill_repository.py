"""
Skill Repository

Database operations for Skill.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.skill import Skill
from app.repositories.base_repository import BaseRepository


class SkillRepository(
    BaseRepository[Skill],
):
    """
    Repository for Skill.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Skill,
        )

    def count(
        self,
    ) -> int:
        """
        Return total number of skills.
        """

        return self.db.query(
            Skill,
        ).count()

    def find_by_name(
        self,
        name: str,
    ) -> Skill | None:
        """
        Find skill by name.
        """

        stmt = (
            select(Skill)
            .where(
                Skill.name == name,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_by_category(
        self,
        category_id: int,
    ) -> list[Skill]:
        """
        Return skills of a category.
        """

        stmt = (
            select(Skill)
            .where(
                Skill.category_id == category_id,
            )
            .order_by(
                Skill.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )