"""
Skill Service

Business logic for Skill.
"""

from app.core.portfolio_cache import portfolio_cache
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
from app.schemas.skill import SkillCreate, SkillUpdate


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

        if not self.category_repository.exists_by_id(
            category_id,
        ):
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
            category_id=category_id,
        )

        saved = self.skill_repository.save(
            skill,
        )
        portfolio_cache.invalidate()
        return saved

    def find_by_category(
        self,
        category_id: int,
    ) -> list[Skill]:
        """
        Return skills of a category.
        """

        if not self.category_repository.exists_by_id(
            category_id,
        ):
            raise ResourceNotFoundException(
                "Skill category not found."
            )

        return self.skill_repository.find_by_category(
            category_id,
        )

    def find_by_id(
        self,
        skill_id: int,
    ) -> Skill:
        """
        Find skill by id.
        """

        skill = self.skill_repository.find_by_id(skill_id)

        if skill is None:
            raise ResourceNotFoundException(
                "Skill not found."
            )

        return skill

    def update(
        self,
        skill_id: int,
        data: SkillUpdate,
    ) -> Skill:
        """
        Update skill in place.
        """

        skill = self.find_by_id(skill_id)
        updates = data.model_dump(exclude_unset=True)

        if "name" in updates and updates["name"] != skill.name:
            existing = self.skill_repository.find_by_name(updates["name"])
            if existing and existing.id != skill.id:
                raise DuplicateResourceException(
                    "Skill already exists."
                )

        if "category_id" in updates and updates["category_id"] is not None:
            category = self.category_repository.find_by_id(
                updates["category_id"]
            )
            if category is None:
                raise ResourceNotFoundException(
                    "Skill category not found."
                )
            skill.category = category

        for field, value in updates.items():
            if field == "category_id":
                continue
            setattr(skill, field, value)

        updated = self.skill_repository.update(skill)
        portfolio_cache.invalidate()
        return updated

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
        portfolio_cache.invalidate()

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