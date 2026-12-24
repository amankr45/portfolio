"""
Authentication API

REST API endpoints for administrator authentication.
"""

from fastapi import APIRouter, status

from app.core.auth import (
    authenticate_admin,
    create_access_token,
)
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
)
def login(
    credentials: LoginRequest,
):
    """
    Authenticate administrator credentials and issue a signed JWT.
    """

    admin_subject = authenticate_admin(
        username=credentials.username,
        password=credentials.password,
    )

    access_token, expires_in = create_access_token(
        subject=admin_subject,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        expires_in=expires_in,
    )
