"""
Experience Schemas

Pydantic schemas for Experience.
"""

from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
)


class ExperienceCreate(BaseModel):
    """
    Schema for creating an experience.
    """

    company_name: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    position: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    employment_type: str = Field(
        ...,
        min_length=1,
        max_length=100,
    )

    location: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    start_date: date = Field(
        ...,
    )

    end_date: date | None = Field(
        default=None,
    )

    currently_working: bool = False

    description: str = Field(
        ...,
        min_length=1,
        max_length=3000,
    )

    company_logo: HttpUrl | None = None

    display_order: int = Field(
        default=0,
        ge=0,
    )


class ExperienceResponse(BaseModel):
    """
    Experience response schema.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int
    company_name: str
    position: str
    employment_type: str
    location: str
    start_date: date
    end_date: date | None
    currently_working: bool
    description: str
    company_logo: HttpUrl | None
    display_order: int
