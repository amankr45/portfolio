"""
Education Repository

Database operations for Education.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.education import Education
from app.repositories.base_repository import BaseRepository


class EducationRepository(
    BaseRepository[Education],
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

    def find_by_id(
        self,
        education_id: int,
    ) -> Education | None:
        """
        Find education by id.
        """

        stmt = (
            select(Education)
            .where(
                Education.id == education_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_all_ordered(
        self,
    ) -> list[Education]:
        """
        Return all education records ordered by display order.
        """

        stmt = (
            select(Education)
            .order_by(
                Education.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )