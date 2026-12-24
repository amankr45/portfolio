"""
Security & JWT Authentication Utilities

Implements RFC 7519 HS256 JWT token generation and verification
along with FastAPI admin authentication dependency.
"""

import base64
import hashlib
import hmac
import json
import time
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core import config

bearer_scheme = HTTPBearer(auto_error=False)


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def verify_admin_credentials(username: str, password: str) -> bool:
    """
    Verify owner credentials using constant-time comparison.
    """

    valid_user = hmac.compare_digest(username, config.ADMIN_USERNAME)
    valid_pass = hmac.compare_digest(password, config.ADMIN_PASSWORD)
    return valid_user and valid_pass


def create_access_token(
    subject: str,
    expires_minutes: int | None = None,
) -> str:
    """
    Create a signed HS256 JWT access token.
    """

    now = int(time.time())
    ttl_minutes = (
        expires_minutes
        if expires_minutes is not None
        else config.JWT_EXPIRE_MINUTES
    )

    header = {
        "alg": config.JWT_ALGORITHM,
        "typ": "JWT",
    }
    payload = {
        "sub": subject,
        "iat": now,
        "exp": now + ttl_minutes * 60,
    }

    header_b64 = _b64url_encode(
        json.dumps(header, separators=(",", ":")).encode("utf-8")
    )
    payload_b64 = _b64url_encode(
        json.dumps(payload, separators=(",", ":")).encode("utf-8")
    )
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")

    signature = hmac.new(
        config.JWT_SECRET_KEY.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()
    signature_b64 = _b64url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"


def decode_access_token(token: str) -> dict[str, Any]:
    """
    Decode and validate an HS256 JWT access token.
    Raises ValueError if the token is malformed, invalid, or expired.
    """

    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Invalid token format.")

    header_b64, payload_b64, signature_b64 = parts
    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")

    expected_signature = hmac.new(
        config.JWT_SECRET_KEY.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()

    try:
        provided_signature = _b64url_decode(signature_b64)
    except Exception as exc:
        raise ValueError("Invalid token signature encoding.") from exc

    if not hmac.compare_digest(expected_signature, provided_signature):
        raise ValueError("Invalid token signature.")

    try:
        header = json.loads(_b64url_decode(header_b64))
        payload = json.loads(_b64url_decode(payload_b64))
    except Exception as exc:
        raise ValueError("Invalid token payload.") from exc

    if header.get("alg") != config.JWT_ALGORITHM:
        raise ValueError("Unsupported token algorithm.")

    exp = payload.get("exp")
    if not isinstance(exp, (int, float)) or time.time() >= exp:
        raise ValueError("Token has expired.")

    if not payload.get("sub"):
        raise ValueError("Token subject missing.")

    return payload


def require_admin(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    """
    FastAPI dependency enforcing valid admin JWT authentication.
    """

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    return str(payload["sub"])
