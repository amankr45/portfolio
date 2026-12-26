"""
Contact Repository

Database operations for Contact.
"""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.constants.contact import ContactStatus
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

    def count_by_status(
        self,
        status: str | None = None,
    ) -> int:
        """
        Return contact count, optionally filtered by status using ix_contacts_status.
        """

        stmt = select(func.count()).select_from(Contact)
        if status is not None:
            stmt = stmt.where(Contact.status == status)

        return int(self.db.execute(stmt).scalar_one())

    def get_summary(
        self,
    ) -> dict[str, int]:
        """
        Return total and unread contact counts via indexed COUNT(*) queries.
        """

        return {
            "total": self.count_by_status(),
            "unread": self.count_by_status(ContactStatus.UNREAD.value),
        }

    def find_paginated(
        self,
        limit: int = 50,
        offset: int = 0,
        status: str | None = None,
    ) -> list[Contact]:
        """
        Return a bounded page of contacts ordered by newest first.
        """

        stmt = select(Contact)
        if status is not None:
            stmt = stmt.where(Contact.status == status)

        stmt = (
            stmt.order_by(Contact.created_at.desc(), Contact.id.desc())
            .limit(limit)
            .offset(offset)
        )

        return list(self.db.execute(stmt).scalars().all())