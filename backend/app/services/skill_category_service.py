"""
Skill Category Service

Business logic for Skill Category.
"""

from app.models.skill_category import SkillCategory
from app.repositories.skill_category_repository import SkillCategoryRepository
from app.schemas.skill_category import (
    SkillCategoryCreate,
    SkillCategoryUpdate,
)
from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)


class SkillCategoryService:
    """
    Service for Skill Category.
    """

    def __init__(
        self,
        repository: SkillCategoryRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: SkillCategoryCreate,
    ) -> SkillCategory:
        """
        Save a new skill category.
        """

        existing = self.repository.find_by_name(
            data.name
        )

        if existing:
            raise DuplicateResourceException(
                "Skill category already exists."
            )

        category = SkillCategory(
            name=data.name,
            display_order=data.display_order,
        )

        return self.repository.save(category)

    def find_all(self):
        """
        Return all categories.
        """

        return self.repository.find_all_ordered()

    def find_by_id(
        self,
        category_id: int,
    ) -> SkillCategory:
        """
        Find skill category by id.
        """

        category = self.repository.find_by_id(
            category_id
        )

        if category is None:
            raise ResourceNotFoundException(
                "Skill category not found."
            )

        return category

    def update(
        self,
        category_id: int,
        data: SkillCategoryUpdate,
    ) -> SkillCategory:
        """
        Update a skill category in place.
        """

        category = self.find_by_id(category_id)
        updates = data.model_dump(exclude_unset=True)

        if "name" in updates and updates["name"] != category.name:
            existing = self.repository.find_by_name(updates["name"])
            if existing and existing.id != category.id:
                raise DuplicateResourceException(
                    "Skill category already exists."
                )

        for field, value in updates.items():
            if value is not None:
                setattr(category, field, value)

        return self.repository.update(category)

    def delete(
        self,
        category: SkillCategory,
    ):
        """
        Delete category.
        """

        self.repository.delete(category)

    def delete_by_id(
        self,
        category_id: int,
    ) -> None:
        """
        Delete category by id.
        """

        deleted = self.repository.delete_by_id(
            category_id,
        )

        if not deleted:
            raise ResourceNotFoundException(
                "Skill category not found."
            )


    def get_skill_categories(self):
        """
        Return all skill categories.
        """

        return self.repository.find_all_ordered()