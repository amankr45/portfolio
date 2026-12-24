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