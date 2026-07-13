"""
Social Link Repository

Database operations for Social Link.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.social_link import SocialLink
from app.repositories.base_repository import BaseRepository


class SocialLinkRepository(
    BaseRepository[SocialLink],
):
    """
    Repository for Social Link.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            SocialLink,
        )

    def find_by_platform(
        self,
        platform: str,
    ) -> SocialLink | None:
        """
        Find social link by platform.
        """

        stmt = (
            select(SocialLink)
            .where(
                SocialLink.platform == platform,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_by_id(
        self,
        social_link_id: int,
    ) -> SocialLink | None:
        """
        Find social link by id.
        """

        stmt = (
            select(SocialLink)
            .where(
                SocialLink.id == social_link_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_all_ordered(
        self,
    ) -> list[SocialLink]:
        """
        Return all social links ordered by display order.
        """

        stmt = (
            select(SocialLink)
            .order_by(
                SocialLink.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def find_featured(
        self,
    ) -> list[SocialLink]:
        """
        Return featured social links.
        """

        stmt = (
            select(SocialLink)
            .where(
                SocialLink.featured.is_(True),
            )
            .order_by(
                SocialLink.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )