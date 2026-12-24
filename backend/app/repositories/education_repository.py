"""
Education Repository

Database operations for Education.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.education import Education
from app.repositories.base_repository import OrderedRepository


class EducationRepository(
    OrderedRepository[Education],
):
    """
    Repository for Education.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Education,
        )

    def find_by_institution_name(
        self,
        institution_name: str,
    ) -> Education | None:
        """
        Find education by institution name.
        """

        stmt = (
            select(Education)
            .where(
                Education.institution_name
                == institution_name,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()