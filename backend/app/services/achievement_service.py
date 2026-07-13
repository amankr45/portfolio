"""
Achievement Service

Business logic for Achievement.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.achievement import Achievement
from app.repositories.achievement_repository import (
    AchievementRepository,
)
from app.schemas.achievement import (
    AchievementCreate,
)


class AchievementService:
    """
    Service for Achievement.
    """

    def __init__(
        self,
        repository: AchievementRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: AchievementCreate,
    ) -> Achievement:
        """
        Save a new achievement.
        """

        existing = self.repository.find_by_title(
            data.title,
        )

        if existing:
            raise DuplicateResourceException(
                "Achievement already exists."
            )

        achievement = Achievement(
            title=data.title,
            description=data.description,
            issuer=data.issuer,
            achievement_date=data.achievement_date,
            image_url=(
                str(data.image_url)
                if data.image_url
                else None
            ),
            featured=data.featured,
            display_order=data.display_order,
        )

        return self.repository.save(
            achievement,
        )

    def find_all(
        self,
    ) -> list[Achievement]:
        """
        Return all achievements.
        """

        return self.repository.find_all_ordered()

    def find_featured(
        self,
    ) -> list[Achievement]:
        """
        Return featured achievements.
        """

        return self.repository.find_featured()

    def find_by_id(
        self,
        achievement_id: int,
    ) -> Achievement:
        """
        Find achievement by id.
        """

        achievement = self.repository.find_by_id(
            achievement_id,
        )

        if achievement is None:
            raise ResourceNotFoundException(
                "Achievement not found."
            )

        return achievement

    def delete(
        self,
        achievement: Achievement,
    ) -> None:
        """
        Delete achievement.
        """

        self.repository.delete(
            achievement,
        )