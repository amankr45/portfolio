"""
Certificate Schemas

Pydantic schemas for Certificate.
"""

from datetime import date

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    HttpUrl,
)


class CertificateCreate(BaseModel):
    """
    Schema for creating a certificate.
    """

    title: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    issuer: str = Field(
        ...,
        min_length=1,
        max_length=200,
    )

    issue_date: date = Field(
        ...,
    )

    expiry_date: date | None = Field(
        default=None,
    )

    credential_id: str | None = Field(
        default=None,
        max_length=200,
    )

    credential_url: HttpUrl | None = None

    image_url: HttpUrl | None = None

    featured: bool = False

    display_order: int = Field(
        default=0,
        ge=0,
    )


class CertificateUpdate(BaseModel):
    """
    Partial update schema for Certificate.
    """

    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    issuer: str | None = Field(
        default=None,
        min_length=1,
        max_length=200,
    )

    issue_date: date | None = None

    expiry_date: date | None = None

    credential_id: str | None = Field(
        default=None,
        max_length=200,
    )

    credential_url: HttpUrl | None = None

    image_url: HttpUrl | None = None

    featured: bool | None = None

    display_order: int | None = Field(
        default=None,
        ge=0,
    )


class CertificateResponse(BaseModel):
    """
    Certificate response schema.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    id: int

    title: str

    issuer: str

    issue_date: date

    expiry_date: date | None

    credential_id: str | None

    credential_url: HttpUrl | None

    image_url: HttpUrl | None

    featured: bool

    display_order: int