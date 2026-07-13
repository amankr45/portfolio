"""
Achievement Repository

Database operations for Achievement.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.achievement import Achievement
from app.repositories.base_repository import BaseRepository


class AchievementRepository(
    BaseRepository[Achievement],
):
    """
    Repository for Achievement.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Achievement,
        )

    def find_by_title(
        self,
        title: str,
    ) -> Achievement | None:
        """
        Find achievement by title.
        """

        stmt = (
            select(Achievement)
            .where(
                Achievement.title == title,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_by_id(
        self,
        achievement_id: int,
    ) -> Achievement | None:
        """
        Find achievement by id.
        """

        stmt = (
            select(Achievement)
            .where(
                Achievement.id == achievement_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_all_ordered(
        self,
    ) -> list[Achievement]:
        """
        Return all achievements ordered by display order.
        """

        stmt = (
            select(Achievement)
            .order_by(
                Achievement.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def find_featured(
        self,
    ) -> list[Achievement]:
        """
        Return featured achievements.
        """

        stmt = (
            select(Achievement)
            .where(
                Achievement.featured.is_(True),
            )
            .order_by(
                Achievement.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )