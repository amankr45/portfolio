"""
Certificate Repository

Database operations for Certificate.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.certificate import Certificate
from app.repositories.base_repository import FeaturedRepository


class CertificateRepository(
    FeaturedRepository[Certificate],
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