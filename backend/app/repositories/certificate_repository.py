"""
Certificate Repository

Database operations for Certificate.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.certificate import Certificate
from app.repositories.base_repository import BaseRepository


class CertificateRepository(
    BaseRepository[Certificate],
):
    """
    Repository for Certificate.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Certificate,
        )

    def find_by_title(
        self,
        title: str,
    ) -> Certificate | None:
        """
        Find certificate by title.
        """

        stmt = (
            select(Certificate)
            .where(
                Certificate.title == title,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_by_id(
        self,
        certificate_id: int,
    ) -> Certificate | None:
        """
        Find certificate by id.
        """

        stmt = (
            select(Certificate)
            .where(
                Certificate.id == certificate_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_all_ordered(
        self,
    ) -> list[Certificate]:
        """
        Return all certificates ordered by display order.
        """

        stmt = (
            select(Certificate)
            .order_by(
                Certificate.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def find_featured(
        self,
    ) -> list[Certificate]:
        """
        Return featured certificates.
        """

        stmt = (
            select(Certificate)
            .where(
                Certificate.featured.is_(True),
            )
            .order_by(
                Certificate.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )