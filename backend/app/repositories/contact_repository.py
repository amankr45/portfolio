"""
Contact Repository

Database operations for Contact.
"""

from collections.abc import Iterator

from sqlalchemy import delete, func, or_, select, update
from sqlalchemy.orm import Session

from app.constants.contact import ContactStatus
from app.models.contact import (
    Contact,
)
from app.repositories.base_repository import (
    BaseRepository,
)


def _escape_like_pattern(value: str) -> str:
    """
    Escape SQL LIKE wildcard characters in a user search term.
    """

    return (
        value.replace("\\", "\\\\")
        .replace("%", "\\%")
        .replace("_", "\\_")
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

    def _apply_filters(
        self,
        stmt,
        status: str | None = None,
        q: str | None = None,
    ):
        if status is not None:
            stmt = stmt.where(Contact.status == status)

        if q is not None:
            term = q.strip()
            if term:
                pattern = f"%{_escape_like_pattern(term)}%"
                stmt = stmt.where(
                    or_(
                        Contact.name.ilike(pattern, escape="\\"),
                        Contact.email.ilike(pattern, escape="\\"),
                        Contact.subject.ilike(pattern, escape="\\"),
                        Contact.message.ilike(pattern, escape="\\"),
                    )
                )

        return stmt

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

    def find_paginated(
        self,
        limit: int = 50,
        offset: int = 0,
        status: str | None = None,
    ) -> list[Contact]:
        """
        Return a bounded page of contacts ordered by newest first.
        """

        stmt = self._apply_filters(select(Contact), status=status)
        stmt = (
            stmt.order_by(Contact.created_at.desc(), Contact.id.desc())
            .limit(limit)
            .offset(offset)
        )

        return list(self.db.execute(stmt).scalars().all())

    def find_filtered(
        self,
        status: str | None = None,
        q: str | None = None,
    ) -> list[Contact]:
        """
        Return contacts filtered by optional status and search query, newest first.
        """

        stmt = self._apply_filters(select(Contact), status=status, q=q)
        stmt = stmt.order_by(Contact.created_at.desc(), Contact.id.desc())

        return list(self.db.execute(stmt).scalars().all())

    def iter_for_export(
        self,
        status: str | None = None,
        q: str | None = None,
        batch_size: int = 200,
    ) -> Iterator[Contact]:
        """
        Yield matching contacts in batches for streaming CSV export.
        """

        stmt = self._apply_filters(select(Contact), status=status, q=q)
        stmt = stmt.order_by(Contact.created_at.desc(), Contact.id.desc())

        result = self.db.execute(stmt.execution_options(yield_per=batch_size))
        for contact in result.scalars():
            yield contact

    def get_summary(
        self,
    ) -> dict[str, int]:
        """
        Return contact counts grouped by indexed Contact.status.
        """

        stmt = (
            select(Contact.status, func.count())
            .group_by(Contact.status)
        )
        rows = self.db.execute(stmt).all()
        counts = {
            ContactStatus.UNREAD.value: 0,
            ContactStatus.READ.value: 0,
            ContactStatus.ARCHIVED.value: 0,
        }
        total = 0
        for status_value, count in rows:
            int_count = int(count)
            total += int_count
            if status_value in counts:
                counts[status_value] = int_count

        return {
            "total": total,
            "unread": counts[ContactStatus.UNREAD.value],
            "read": counts[ContactStatus.READ.value],
            "archived": counts[ContactStatus.ARCHIVED.value],
        }

    def bulk_update_status(
        self,
        contact_ids: list[int],
        status: str,
    ) -> int:
        """
        Update status for multiple contacts in a single transaction.
        """

        if not contact_ids:
            return 0

        try:
            stmt = (
                update(Contact)
                .where(Contact.id.in_(contact_ids))
                .values(status=status)
            )
            result = self.db.execute(stmt)
            self.db.commit()
            return int(result.rowcount or 0)
        except Exception:
            self.db.rollback()
            raise

    def bulk_delete(
        self,
        contact_ids: list[int],
    ) -> int:
        """
        Delete multiple contacts in a single transaction.
        """

        if not contact_ids:
            return 0

        try:
            stmt = delete(Contact).where(Contact.id.in_(contact_ids))
            result = self.db.execute(stmt)
            self.db.commit()
            return int(result.rowcount or 0)
        except Exception:
            self.db.rollback()
            raise
