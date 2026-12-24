"""
Education Schemas

Pydantic schemas for Education.
"""

from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
)


class EducationCreate(BaseModel):
    """
    Schema for creating an education record.
    """

    institution_name: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    degree: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    field_of_study: str = Field(
        ...,
        min_length=1,
        max_length=200,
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

    currently_studying: bool = False

    grade: str | None = Field(
        default=None,
        max_length=100,
    )

    description: str | None = Field(
        default=None,
        max_length=3000,
    )

    institution_logo: HttpUrl | None = None

    display_order: int = Field(
        default=0,
        ge=0,
    )


class EducationUpdate(BaseModel):
    """
    Partial update schema for Education.
    """

    institution_name: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    degree: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    field_of_study: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    location: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    start_date: date | None = None

    end_date: date | None = None

    currently_studying: bool | None = None

    grade: str | None = Field(
        default=None,
        max_length=100,
    )

    description: str | None = Field(
        default=None,
        max_length=3000,
    )

    institution_logo: HttpUrl | None = None

    display_order: int | None = Field(
        default=None,
        ge=0,
    )


class EducationResponse(BaseModel):
    """
    Education response schema.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int
    institution_name: str
    degree: str
    field_of_study: str
    location: str
    start_date: date
    end_date: date | None
    currently_studying: bool
    grade: str | None
    description: str | None
    institution_logo: HttpUrl | None
    display_order: int