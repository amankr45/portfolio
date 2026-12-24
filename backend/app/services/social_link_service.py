"""
Social Link Service

Business logic for Social Link.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.social_link import SocialLink
from app.repositories.social_link_repository import (
    SocialLinkRepository,
)
from app.schemas.social_link import (
    SocialLinkCreate,
    SocialLinkUpdate,
)


class SocialLinkService:
    """
    Service for Social Link.
    """

    def __init__(
        self,
        repository: SocialLinkRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: SocialLinkCreate,
    ) -> SocialLink:
        """
        Save a new social link.
        """

        existing = self.repository.find_by_platform(
            data.platform,
        )

        if existing:
            raise DuplicateResourceException(
                "Social link already exists."
            )

        social_link = SocialLink(
            platform=data.platform,
            url=str(data.url),
            icon=data.icon,
            username=data.username,
            featured=data.featured,
            display_order=data.display_order,
        )

        return self.repository.save(
            social_link,
        )

    def find_all(
        self,
    ) -> list[SocialLink]:
        """
        Return all social links.
        """

        return self.repository.find_all_ordered()

    def find_featured(
        self,
    ) -> list[SocialLink]:
        """
        Return featured social links.
        """

        return self.repository.find_featured()

    def find_by_id(
        self,
        social_link_id: int,
    ) -> SocialLink:
        """
        Find social link by id.
        """

        social_link = self.repository.find_by_id(
            social_link_id,
        )

        if social_link is None:
            raise ResourceNotFoundException(
                "Social link not found."
            )

        return social_link

    def update(
        self,
        social_link_id: int,
        data: SocialLinkUpdate,
    ) -> SocialLink:
        """
        Update social link in place.
        """

        social_link = self.find_by_id(social_link_id)
        updates = data.model_dump(exclude_unset=True)

        if (
            "platform" in updates
            and updates["platform"] != social_link.platform
        ):
            existing = self.repository.find_by_platform(updates["platform"])
            if existing and existing.id != social_link.id:
                raise DuplicateResourceException(
                    "Social link already exists."
                )

        for field, value in updates.items():
            if field == "url" and value is not None:
                setattr(social_link, field, str(value))
            else:
                setattr(social_link, field, value)

        return self.repository.update(social_link)

    def delete(
        self,
        social_link: SocialLink,
    ) -> None:
        """
        Delete social link.
        """

        self.repository.delete(
            social_link,
        )