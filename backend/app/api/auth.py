"""
Authentication API

REST API endpoints for admin authentication.
"""

from fastapi import APIRouter, Depends

from app.core.auth import (
    authenticate_admin,
    create_access_token,
    require_admin,
)
from app.schemas.auth import (
    AdminUserResponse,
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
)
def login(
    payload: LoginRequest,
):
    """
    Authenticate portfolio owner and return a JWT access token.
    """

    username = authenticate_admin(payload.username, payload.password)
    token, _ = create_access_token(subject=username)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        username=username,
    )


@router.get(
    "/me",
    response_model=AdminUserResponse,
)
def get_current_admin(
    username: str = Depends(require_admin),
):
    """
    Return the currently authenticated admin user.
    """

    return AdminUserResponse(username=username)
