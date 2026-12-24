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
