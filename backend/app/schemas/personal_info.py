"""
Pydantic Schemas

Personal Information Schemas.
"""

from pydantic import BaseModel, ConfigDict, EmailStr, HttpUrl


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

    resume_url: HttpUrl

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

    resume_url: HttpUrl | None = None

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

    resume_url: HttpUrl

    status: str

    model_config = ConfigDict(
        from_attributes=True,
    )