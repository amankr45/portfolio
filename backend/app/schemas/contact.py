"""
Pydantic Schemas

Contact Request & Response Schemas.
"""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field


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


class ContactResponse(BaseModel):
    """
    Response schema.
    """

    id: int

    name: str

    email: EmailStr

    subject: str

    message: str

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True,
    )
