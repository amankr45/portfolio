"""
Education Service

Business logic for Education.
"""

from app.core.portfolio_cache import portfolio_cache
from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.education import Education
from app.repositories.education_repository import (
    EducationRepository,
)
from app.schemas.education import (
    EducationCreate,
    EducationUpdate,
)


class EducationService:
    """
    Service for Education.
    """

    def __init__(
        self,
        repository: EducationRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: EducationCreate,
    ) -> Education:
        """
        Save a new education record.
        """

        existing = self.repository.find_by_institution_name(
            data.institution_name,
        )

        if existing:
            raise DuplicateResourceException(
                "Education record already exists."
            )

        education = Education(
            institution_name=data.institution_name,
            degree=data.degree,
            field_of_study=data.field_of_study,
            location=data.location,
            start_date=data.start_date,
            end_date=data.end_date,
            currently_studying=data.currently_studying,
            grade=data.grade,
            description=data.description,
            institution_logo=(
                str(data.institution_logo)
                if data.institution_logo
                else None
            ),
            display_order=data.display_order,
        )

        saved = self.repository.save(
            education,
        )
        portfolio_cache.invalidate()
        return saved

    def find_all(
        self,
    ) -> list[Education]:
        """
        Return all education records.
        """

        return self.repository.find_all_ordered()

    def find_by_id(
        self,
        education_id: int,
    ) -> Education:
        """
        Find education by id.
        """

        education = self.repository.find_by_id(
            education_id,
        )

        if education is None:
            raise ResourceNotFoundException(
                "Education not found."
            )

        return education

    def update(
        self,
        education_id: int,
        data: EducationUpdate,
    ) -> Education:
        """
        Update education record in place.
        """

        education = self.find_by_id(education_id)
        updates = data.model_dump(exclude_unset=True)

        if (
            "institution_name" in updates
            and updates["institution_name"] != education.institution_name
        ):
            existing = self.repository.find_by_institution_name(
                updates["institution_name"]
            )
            if existing and existing.id != education.id:
                raise DuplicateResourceException(
                    "Education record already exists."
                )

        for field, value in updates.items():
            if field == "institution_logo":
                setattr(
                    education,
                    field,
                    str(value) if value is not None else None,
                )
            else:
                setattr(education, field, value)

        updated = self.repository.update(education)
        portfolio_cache.invalidate()
        return updated

    def delete(
        self,
        education: Education,
    ) -> None:
        """
        Delete education.
        """

        self.repository.delete(
            education,
        )
        portfolio_cache.invalidate()