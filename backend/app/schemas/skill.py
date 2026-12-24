"""
Skill Schemas
"""

from pydantic import BaseModel, ConfigDict, Field


class SkillCreate(BaseModel):
    """
    Request schema.
    """

    name: str = Field(
        min_length=2,
        max_length=100,
    )

    icon: str | None = None

    proficiency: int = Field(
        ge=0,
        le=100,
    )

    display_order: int = 0


class SkillUpdate(BaseModel):
    """
    Partial update schema for Skill.
    """

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    icon: str | None = None

    proficiency: int | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    display_order: int | None = None

    category_id: int | None = None


class SkillResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    name: str

    icon: str | None

    proficiency: int

    display_order: int

    model_config = ConfigDict(
        from_attributes=True,
    )