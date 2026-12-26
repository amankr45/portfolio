"""
Project Schemas
"""

from pydantic import BaseModel, ConfigDict, Field, HttpUrl

from app.schemas.project_highlight import (
    ProjectHighlightCreate,
    ProjectHighlightResponse,
)
from app.schemas.project_technology import (
    ProjectTechnologyCreate,
    ProjectTechnologyResponse,
)


class ProjectCreate(BaseModel):
    """
    Request schema.
    """

    title: str = Field(
        min_length=3,
        max_length=200,
    )

    code_name: str = Field(
        min_length=3,
        max_length=100,
    )

    description: str = Field(
        min_length=10,
        max_length=3000,
    )

    github_url: HttpUrl

    live_url: HttpUrl | None = None

    image_url: HttpUrl | None = None

    status: str

    is_published: bool = True

    featured: bool = False

    display_order: int = 0

    technologies: list[ProjectTechnologyCreate]

    highlights: list[ProjectHighlightCreate]


class ProjectUpdate(BaseModel):
    """
    Partial update schema for Project.
    """

    title: str | None = Field(
        default=None,
        min_length=3,
        max_length=200,
    )

    code_name: str | None = Field(
        default=None,
        min_length=3,
        max_length=100,
    )

    description: str | None = Field(
        default=None,
        min_length=10,
        max_length=3000,
    )

    github_url: HttpUrl | None = None

    live_url: HttpUrl | None = None

    image_url: HttpUrl | None = None

    status: str | None = None

    is_published: bool | None = None

    featured: bool | None = None

    display_order: int | None = None

    technologies: list[ProjectTechnologyCreate] | None = None

    highlights: list[ProjectHighlightCreate] | None = None


class ProjectResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    title: str

    code_name: str

    description: str

    github_url: HttpUrl

    live_url: HttpUrl | None

    image_url: HttpUrl | None

    status: str

    is_published: bool

    featured: bool

    display_order: int

    technologies: list[ProjectTechnologyResponse]

    highlights: list[ProjectHighlightResponse]

    model_config = ConfigDict(
        from_attributes=True,
    )