"""
Authentication Schemas
"""

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    """
    Admin login request payload.
    """

    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=200)


class TokenResponse(BaseModel):
    """
    JWT token response payload.
    """

    access_token: str
    token_type: str = "bearer"
    username: str


class AdminUserResponse(BaseModel):
    """
    Authenticated admin identity response.
    """

    username: str
