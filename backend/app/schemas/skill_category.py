"""
Skill Category Schemas
"""

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.skill import SkillResponse


class SkillCategoryCreate(BaseModel):
    """
    Request schema.
    """

    name: str = Field(
        min_length=2,
        max_length=100,
    )

    display_order: int = 0


class SkillCategoryUpdate(BaseModel):
    """
    Partial update schema for Skill Category.
    """

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    display_order: int | None = None


class SkillCategoryResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    name: str

    display_order: int

    skills: list[SkillResponse]

    model_config = ConfigDict(
        from_attributes=True,
    )