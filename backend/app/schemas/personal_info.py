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
    HttpUrl,
    TypeAdapter,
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

    model_config = ConfigDict(
        from_attributes=True,
    )