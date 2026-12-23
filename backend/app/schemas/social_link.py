"""
Social Link Schemas

Pydantic schemas for Social Link.
"""

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
)


class SocialLinkCreate(BaseModel):
    """
    Schema for creating a social link.
    """

    platform: str = Field(
        ...,
        min_length=1,
        max_length=100,
    )

    url: HttpUrl

    icon: str | None = Field(
        default=None,
        max_length=255,
    )

    username: str | None = Field(
        default=None,
        max_length=150,
    )

    featured: bool = True

    display_order: int = Field(
        default=0,
        ge=0,
    )


class SocialLinkUpdate(BaseModel):
    """
    Partial update schema for Social Link.
    """

    platform: str | None = Field(
        default=None,
        min_length=1,
        max_length=100,
    )

    url: HttpUrl | None = None

    icon: str | None = Field(
        default=None,
        max_length=255,
    )

    username: str | None = Field(
        default=None,
        max_length=150,
    )

    featured: bool | None = None

    display_order: int | None = Field(
        default=None,
        ge=0,
    )


class SocialLinkResponse(BaseModel):
    """
    Social Link response schema.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int
    platform: str
    url: HttpUrl
    icon: str | None
    username: str | None
    featured: bool
    display_order: int