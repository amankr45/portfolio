"""
Pydantic Schemas

Contact Request & Response Schemas.
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.constants.contact import ContactStatus


class ContactCreate(BaseModel):
    """
    Request schema.
    """

    name: str = Field(
        min_length=2,
        max_length=100,
    )

    email: EmailStr

    subject: str = Field(
        min_length=5,
        max_length=255,
    )

    message: str = Field(
        min_length=10,
        max_length=2000,
    )


class FieldConstraints(BaseModel):
    """
    Length constraints for a single contact form field.
    """

    min_length: int | None = None
    max_length: int | None = None


class ContactConstraintsResponse(BaseModel):
    """
    Authoritative validation constraints derived from ContactCreate.
    """

    name: FieldConstraints
    email: FieldConstraints
    subject: FieldConstraints
    message: FieldConstraints


def _extract_field_constraints(field_name: str) -> FieldConstraints:
    field_info = ContactCreate.model_fields[field_name]
    min_length: int | None = None
    max_length: int | None = None

    for meta in field_info.metadata:
        if hasattr(meta, "min_length") and meta.min_length is not None:
            min_length = meta.min_length
        if hasattr(meta, "max_length") and meta.max_length is not None:
            max_length = meta.max_length

    return FieldConstraints(
        min_length=min_length,
        max_length=max_length,
    )


def get_contact_constraints() -> ContactConstraintsResponse:
    """
    Build contact field constraints directly from ContactCreate metadata.
    """

    return ContactConstraintsResponse(
        name=_extract_field_constraints("name"),
        email=_extract_field_constraints("email"),
        subject=_extract_field_constraints("subject"),
        message=_extract_field_constraints("message"),
    )


class ContactUpdate(BaseModel):
    """
    Partial update schema for Contact.
    """

    status: ContactStatus | None = None

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    subject: str | None = Field(
        default=None,
        min_length=5,
        max_length=255,
    )

    message: str | None = Field(
        default=None,
        min_length=10,
        max_length=2000,
    )


class ContactResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    name: str

    email: EmailStr

    subject: str

    message: str

    status: ContactStatus = ContactStatus.UNREAD

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
    )


class ContactSummaryResponse(BaseModel):
    """
    Summary counts for contact inbox badges.
    """

    total: int
    unread: int


class ContactListResponse(BaseModel):
    """
    Paginated response schema for contact inbox listing.
    """

    items: list[ContactResponse]
    total: int
    unread: int
    limit: int
    offset: int
    has_more: bool