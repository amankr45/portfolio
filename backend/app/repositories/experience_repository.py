"""
Experience Repository

Database operations for Experience.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.repositories.base_repository import OrderedRepository


class ExperienceRepository(
    OrderedRepository[Experience],
):
    """
    Repository for Experience.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Experience,
        )

    def find_by_company_name(
        self,
        company_name: str,
    ) -> Experience | None:
        """
        Find experience by company name.
        """

        stmt = (
            select(Experience)
            .where(
                Experience.company_name == company_name,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()