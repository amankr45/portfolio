"""
Skill Service

Business logic for Skill.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.skill import Skill
from app.repositories.skill_category_repository import (
    SkillCategoryRepository,
)
from app.repositories.skill_repository import (
    SkillRepository,
)
from app.schemas.skill import SkillCreate


class SkillService:
    """
    Service for Skill.
    """

    def __init__(
        self,
        skill_repository: SkillRepository,
        category_repository: SkillCategoryRepository,
    ):
        self.skill_repository = skill_repository
        self.category_repository = category_repository

    def save(
        self,
        category_id: int,
        data: SkillCreate,
    ) -> Skill:
        """
        Save a skill under a category.
        """

        category = self.category_repository.find_by_id(
            category_id,
        )

        if category is None:
            raise ResourceNotFoundException(
                "Skill category not found."
            )

        existing = self.skill_repository.find_by_name(
            data.name,
        )

        if existing:
            raise DuplicateResourceException(
                "Skill already exists."
            )

        skill = Skill(
            name=data.name,
            icon=data.icon,
            proficiency=data.proficiency,
            display_order=data.display_order,
            category=category,
        )

        return self.skill_repository.save(
            skill,
        )

    def find_by_category(
        self,
        category_id: int,
    ) -> list[Skill]:
        """
        Return skills of a category.
        """

        category = self.category_repository.find_by_id(
            category_id,
        )

        if category is None:
            raise ResourceNotFoundException(
                "Skill category not found."
            )

        return self.skill_repository.find_by_category(
            category_id,
        )

    def delete(
        self,
        skill: Skill,
    ) -> None:
        """
        Delete skill.
        """

        self.skill_repository.delete(
            skill,
        )

    def get_skills_by_category(
        self,
        category_id: int,
    ) -> list[Skill]:
        """
        Return skills of a category.
        """

        return self.find_by_category(
            category_id,
        )