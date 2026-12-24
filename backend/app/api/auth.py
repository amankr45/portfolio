"""
Authentication API

REST API endpoints for admin authentication.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import (
    create_access_token,
    require_admin,
    verify_admin_credentials,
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

    if not verify_admin_credentials(payload.username, payload.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = create_access_token(subject=payload.username)
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        username=payload.username,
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
