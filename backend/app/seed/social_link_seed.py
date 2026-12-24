"""
Social Link Seeder

Seeds default social links.
"""

import logging

from sqlalchemy.orm import Session

from app.models.social_link import SocialLink
from app.repositories.social_link_repository import (
    SocialLinkRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
)
from app.seed_data.social_links import (
    SOCIAL_LINKS,
)

logger = logging.getLogger(__name__)


def seed_social_links(
    db: Session,
) -> None:
    """
    Seed default social links.
    """

    repository = SocialLinkRepository(db)

    if repository.count() > 0:
        log_skip("Social links")
        return

    social_links = [
        SocialLink(
            platform=item["platform"],
            url=item["url"],
            icon=item["icon"],
            username=item["username"],
            featured=item["featured"],
            display_order=item["display_order"],
        )
        for item in SOCIAL_LINKS
    ]

    db.add_all(social_links)
    db.commit()

    log_success(
        "social links",
        len(social_links),
    )
