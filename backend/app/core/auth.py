"""
JWT Admin Authentication

Provides credential verification, JWT token issuance, and
a reusable FastAPI dependency (`require_admin`) protecting
administrative and private endpoints.
"""

from datetime import datetime, timedelta, timezone
import hmac

import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt

from app.core.config import (
    JWT_ALGORITHM,
    get_admin_password_hash,
    get_admin_username,
    get_jwt_access_token_expire_minutes,
    get_jwt_secret_key,
)

AUTH_HEADERS = {
    "WWW-Authenticate": "Bearer",
}

bearer_scheme = HTTPBearer(auto_error=False)


def _unauthorized(
    detail: str = "Not authenticated",
) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers=AUTH_HEADERS,
    )


def verify_password(
    plain_password: str,
    password_hash: str,
) -> bool:
    """
    Verify a plaintext password against a bcrypt hash using
    constant-time comparison.
    """

    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            password_hash.encode("utf-8"),
        )
    except ValueError:
        return False


def authenticate_admin(
    username: str,
    password: str,
) -> str:
    """
    Verify administrator credentials against environment-configured
    username and bcrypt password hash.

    Fails closed when authentication environment variables are missing.
    """

    admin_username = get_admin_username()
    admin_password_hash = get_admin_password_hash()
    jwt_secret = get_jwt_secret_key()

    if not admin_username or not admin_password_hash or not jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication is not configured",
        )

    username_matches = hmac.compare_digest(
        username,
        admin_username,
    )
    password_matches = verify_password(
        password,
        admin_password_hash,
    )

    if not (username_matches and password_matches):
        raise _unauthorized("Invalid credentials")

    return admin_username


def create_access_token(
    subject: str,
    expires_delta: timedelta | None = None,
) -> tuple[str, int]:
    """
    Create a signed short-lived HS256 JWT access token for the
    authenticated administrator.
    """

    jwt_secret = get_jwt_secret_key()
    if not jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication is not configured",
        )

    if expires_delta is None:
        expire_minutes = get_jwt_access_token_expire_minutes()
        expires_delta = timedelta(minutes=expire_minutes)

    now = datetime.now(timezone.utc)
    expires_at = now + expires_delta

    payload = {
        "sub": subject,
        "role": "admin",
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }

    token = jwt.encode(
        payload,
        jwt_secret,
        algorithm=JWT_ALGORITHM,
    )

    return token, int(expires_delta.total_seconds())


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    """
    FastAPI dependency enforcing valid admin JWT Bearer authentication.
    """

    jwt_secret = get_jwt_secret_key()
    admin_username = get_admin_username()
    admin_password_hash = get_admin_password_hash()

    if not jwt_secret or not admin_username or not admin_password_hash:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication is not configured",
        )

    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise _unauthorized("Authentication credentials were not provided")

    try:
        payload = jwt.decode(
            credentials.credentials,
            jwt_secret,
            algorithms=[JWT_ALGORITHM],
            options={
                "require": ["sub", "exp", "iat"],
            },
        )
    except jwt.ExpiredSignatureError as exc:
        raise _unauthorized("Token has expired") from exc
    except jwt.InvalidTokenError as exc:
        raise _unauthorized("Invalid authentication token") from exc

    subject = payload.get("sub")
    role = payload.get("role")

    if (
        not isinstance(subject, str)
        or not hmac.compare_digest(subject, admin_username)
        or role != "admin"
    ):
        raise _unauthorized("Invalid authentication token")

    return subject
