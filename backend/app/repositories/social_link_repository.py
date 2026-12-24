"""
Social Link Repository

Database operations for Social Link.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.social_link import SocialLink
from app.repositories.base_repository import FeaturedRepository


class SocialLinkRepository(
    FeaturedRepository[SocialLink],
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