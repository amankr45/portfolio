"""
Experience Service

Business logic for Experience.
"""

from app.core.portfolio_cache import portfolio_cache
from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.experience import Experience
from app.repositories.experience_repository import (
    ExperienceRepository,
)
from app.schemas.experience import (
    ExperienceCreate,
    ExperienceUpdate,
)


class ExperienceService:
    """
    Service for Experience.
    """

    def __init__(
        self,
        repository: ExperienceRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: ExperienceCreate,
    ) -> Experience:
        """
        Save a new experience.
        """

        existing = self.repository.find_by_company_name(
            data.company_name,
        )

        if existing:
            raise DuplicateResourceException(
                "Experience already exists."
            )

        experience = Experience(
            company_name=data.company_name,
            position=data.position,
            employment_type=data.employment_type,
            location=data.location,
            start_date=data.start_date,
            end_date=data.end_date,
            currently_working=data.currently_working,
            description=data.description,
            company_logo=(
                str(data.company_logo)
                if data.company_logo
                else None
            ),
            display_order=data.display_order,
        )

        saved = self.repository.save(
            experience,
        )
        portfolio_cache.invalidate()
        return saved

    def find_all(
        self,
    ) -> list[Experience]:
        """
        Return all experiences.
        """

        return self.repository.find_all_ordered()

    def find_by_id(
        self,
        experience_id: int,
    ) -> Experience:
        """
        Find experience by id.
        """

        experience = self.repository.find_by_id(
            experience_id,
        )

        if experience is None:
            raise ResourceNotFoundException(
                "Experience not found."
            )

        return experience

    def update(
        self,
        experience_id: int,
        data: ExperienceUpdate,
    ) -> Experience:
        """
        Update experience in place.
        """

        experience = self.find_by_id(experience_id)
        updates = data.model_dump(exclude_unset=True)

        if (
            "company_name" in updates
            and updates["company_name"] != experience.company_name
        ):
            existing = self.repository.find_by_company_name(
                updates["company_name"]
            )
            if existing and existing.id != experience.id:
                raise DuplicateResourceException(
                    "Experience already exists."
                )

        for field, value in updates.items():
            if field == "company_logo":
                setattr(
                    experience,
                    field,
                    str(value) if value is not None else None,
                )
            else:
                setattr(experience, field, value)

        updated = self.repository.update(experience)
        portfolio_cache.invalidate()
        return updated

    def delete(
        self,
        experience: Experience,
    ) -> None:
        """
        Delete experience.
        """

        self.repository.delete(
            experience,
        )
        portfolio_cache.invalidate()