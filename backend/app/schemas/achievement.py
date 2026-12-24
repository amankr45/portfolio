"""
Achievement Schemas

Pydantic schemas for Achievement.
"""

from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
)


class AchievementCreate(BaseModel):
    """
    Schema for creating an achievement.
    """

    title: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    description: str = Field(
        ...,
        min_length=1,
        max_length=3000,
    )

    issuer: str | None = Field(
        default=None,
        max_length=200,
    )

    achievement_date: date | None = Field(
        default=None,
    )

    image_url: HttpUrl | None = None

    featured: bool = False

    display_order: int = Field(
        default=0,
        ge=0,
    )


class AchievementUpdate(BaseModel):
    """
    Partial update schema for Achievement.
    """

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    description: str | None = Field(
        default=None,
        min_length=1,
        max_length=3000,
    )

    issuer: str | None = Field(
        default=None,
        max_length=200,
    )

    achievement_date: date | None = None

    image_url: HttpUrl | None = None

    featured: bool | None = None

    display_order: int | None = Field(
        default=None,
        ge=0,
    )


class AchievementResponse(BaseModel):
    """
    Achievement response schema.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int
    title: str
    description: str
    issuer: str | None
    achievement_date: date | None
    image_url: HttpUrl | None
    featured: bool
    display_order: int