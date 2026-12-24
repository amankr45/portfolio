"""
Personal Information Repository

Database operations for Personal Information.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.personal_info import (
    PersonalInfo,
)
from app.repositories.base_repository import (
    BaseRepository,
)


class PersonalInfoRepository(
    BaseRepository[PersonalInfo],
):
    """
    Repository for Personal Information.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            PersonalInfo,
        )

    def get_profile(
        self,
    ) -> PersonalInfo | None:
        """
        Return the portfolio owner's profile.
        """

        stmt = select(
            PersonalInfo,
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()
