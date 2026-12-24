"""
Pydantic Schemas

Authentication Request & Response Schemas.
"""

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    """
    Administrator login request schema.
    """

    username: str = Field(
        min_length=1,
        max_length=100,
    )

    password: str = Field(
        min_length=1,
        max_length=256,
    )


class TokenResponse(BaseModel):
    """
    JWT Bearer token response schema.
    """

    access_token: str

    token_type: str = "bearer"

    expires_in: int
