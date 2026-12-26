"""
Pydantic Schemas

Personal Information Schemas.
"""

from typing import Annotated

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    HttpUrl,
    TypeAdapter,
    field_validator,
)

_http_url_adapter = TypeAdapter(HttpUrl)


def _validate_resume_url(value: str) -> str:
    """
    Accept either an absolute HTTP(S) URL or a local /uploads/resumes/*.pdf path.
    """

    if isinstance(value, str) and value.startswith("/uploads/resumes/"):
        if ".." in value or not value.lower().endswith(".pdf"):
            raise ValueError("Invalid resume upload path.")
        return value

    return str(_http_url_adapter.validate_python(value))


ResumeUrl = Annotated[str, AfterValidator(_validate_resume_url)]


class ProfileItem(BaseModel):
    """
    Structured label/value entry for About highlights and Hero metrics.
    """

    label: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., min_length=1, max_length=255)

    @field_validator("label", "value", mode="before")
    @classmethod
    def validate_non_empty_string(cls, v: object) -> object:
        if not isinstance(v, str):
            raise ValueError("Must be a non-empty string.")
        stripped = v.strip()
        if not stripped:
            raise ValueError("Must be a non-empty string.")
        return stripped


class PersonalInfoCreate(BaseModel):
    """
    Request schema.
    """

    name: str

    tagline: str

    hero_title: str

    hero_description: str

    email: EmailStr

    github: HttpUrl

    linkedin: HttpUrl

    location: str

    resume_url: ResumeUrl

    status: str

    about_bio: str | None = Field(default=None, max_length=4000)

    about_highlights: list[ProfileItem] | None = Field(
        default=None,
        max_length=6,
    )

    hero_metrics: list[ProfileItem] | None = Field(
        default=None,
        max_length=6,
    )


class PersonalInfoUpdate(BaseModel):
    """
    Update schema.
    """

    name: str | None = None

    tagline: str | None = None

    hero_title: str | None = None

    hero_description: str | None = None

    email: EmailStr | None = None

    github: HttpUrl | None = None

    linkedin: HttpUrl | None = None

    location: str | None = None

    resume_url: ResumeUrl | None = None

    status: str | None = None

    about_bio: str | None = Field(default=None, max_length=4000)

    about_highlights: list[ProfileItem] | None = Field(
        default=None,
        max_length=6,
    )

    hero_metrics: list[ProfileItem] | None = Field(
        default=None,
        max_length=6,
    )


class PersonalInfoResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    name: str

    tagline: str

    hero_title: str

    hero_description: str

    email: EmailStr

    github: HttpUrl

    linkedin: HttpUrl

    location: str

    resume_url: ResumeUrl

    status: str

    about_bio: str | None = None

    about_highlights: list[ProfileItem] | None = None

    hero_metrics: list[ProfileItem] | None = None

    model_config = ConfigDict(
        from_attributes=True,
    )