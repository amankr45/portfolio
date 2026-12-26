"""
Pydantic Schemas

Contact Request & Response Schemas.
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.constants.contact import ContactStatus

MAX_BULK_CONTACT_IDS = 100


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
    Summary counts for contact inbox filter pills and sidebar badge.
    """

    total: int
    unread: int
    read: int
    archived: int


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


def _validate_positive_contact_ids(contact_ids: list[int]) -> list[int]:
    for contact_id in contact_ids:
        if contact_id <= 0:
            raise ValueError("All contact IDs must be positive integers.")
    return contact_ids


class ContactBulkStatusRequest(BaseModel):
    """
    Request schema for updating status of multiple contacts at once.
    """

    contact_ids: list[int] = Field(
        min_length=1,
        max_length=MAX_BULK_CONTACT_IDS,
    )
    status: ContactStatus

    @field_validator("contact_ids")
    @classmethod
    def validate_ids(cls, value: list[int]) -> list[int]:
        return _validate_positive_contact_ids(value)


class ContactBulkDeleteRequest(BaseModel):
    """
    Request schema for deleting multiple contacts at once.
    """

    contact_ids: list[int] = Field(
        min_length=1,
        max_length=MAX_BULK_CONTACT_IDS,
    )

    @field_validator("contact_ids")
    @classmethod
    def validate_ids(cls, value: list[int]) -> list[int]:
        return _validate_positive_contact_ids(value)


class ContactBulkActionResponse(BaseModel):
    """
    Response schema for bulk triage actions.
    """

    affected_count: int
    summary: ContactSummaryResponse
