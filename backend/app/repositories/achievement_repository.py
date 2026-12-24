"""
Achievement Repository

Database operations for Achievement.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.achievement import Achievement
from app.repositories.base_repository import FeaturedRepository


class AchievementRepository(
    FeaturedRepository[Achievement],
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