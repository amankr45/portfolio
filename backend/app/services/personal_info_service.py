"""
Personal Information Service
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.personal_info import PersonalInfo
from app.repositories.personal_info_repository import (
    PersonalInfoRepository,
)
from app.schemas.personal_info import (
    PersonalInfoCreate,
    PersonalInfoUpdate,
)


class PersonalInfoService:
    """
    Service for Personal Information.
    """

    def __init__(
        self,
        repository: PersonalInfoRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: PersonalInfoCreate,
    ) -> PersonalInfo:
        """
        Save personal profile.
        """

        existing = self.repository.get_profile()

        if existing:
            raise DuplicateResourceException(
                "Profile already exists."
            )

        profile = PersonalInfo(
            name=data.name,
            tagline=data.tagline,
            hero_title=data.hero_title,
            hero_description=data.hero_description,
            email=data.email,
            github=str(data.github),
            linkedin=str(data.linkedin),
            location=data.location,
            resume_url=str(data.resume_url),
            status=data.status,
            about_bio=data.about_bio,
            about_highlights=(
                [item.model_dump() for item in data.about_highlights]
                if data.about_highlights is not None
                else None
            ),
            hero_metrics=(
                [item.model_dump() for item in data.hero_metrics]
                if data.hero_metrics is not None
                else None
            ),
        )

        return self.repository.save(
            profile,
        )

    def get_profile(
        self,
    ) -> PersonalInfo:
        """
        Return personal profile.
        """

        profile = self.repository.get_profile()

        if profile is None:
            raise ResourceNotFoundException(
                "Profile not found."
            )

        return profile

    def update(
        self,
        data: PersonalInfoUpdate,
    ) -> PersonalInfo:
        """
        Update personal profile in place.
        """

        profile = self.get_profile()
        updates = data.model_dump(exclude_unset=True)

        url_fields = {"github", "linkedin", "resume_url"}
        nullable_fields = {"about_bio", "about_highlights", "hero_metrics"}
        for field, value in updates.items():
            if value is None and field not in nullable_fields:
                continue
            if field in url_fields and value is not None:
                setattr(profile, field, str(value))
            else:
                setattr(profile, field, value)

        return self.repository.update(profile)