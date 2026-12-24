"""
Contact Repository

Database operations for Contact.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.contact import (
    Contact,
)
from app.repositories.base_repository import (
    BaseRepository,
)


class ContactRepository(
    BaseRepository[Contact],
):
    """
    Repository for Contact.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Contact,
        )

    def get_contact(
        self,
    ) -> Contact | None:
        """
        Return portfolio contact.
        """

        stmt = select(
            Contact,
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()