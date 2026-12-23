"""
Authentication & Authorization API Tests.
"""

from datetime import datetime, timedelta, timezone
import base64
import json

import jwt
import pytest

from app.core.config import JWT_ALGORITHM
from tests.conftest import (
    TEST_ADMIN_PASSWORD,
    TEST_ADMIN_USERNAME,
    TEST_JWT_SECRET_KEY,
)
from tests.factories.achievement_factory import achievement_factory
from tests.factories.contact_factory import contact_factory
from tests.factories.personal_info_factory import personal_info_factory


PROTECTED_ENDPOINTS = [
    ("GET", "/contacts"),
    ("GET", "/contacts/1"),
    ("DELETE", "/contacts/1"),
    ("POST", "/personal-info"),
    ("POST", "/projects"),
    ("DELETE", "/projects/1"),
    ("POST", "/skill-categories"),
    ("DELETE", "/skill-categories/1"),
    ("POST", "/skill-categories/1/skills"),
    ("POST", "/experiences"),
    ("DELETE", "/experiences/1"),
    ("POST", "/educations"),
    ("DELETE", "/educations/1"),
    ("POST", "/certificates"),
    ("DELETE", "/certificates/1"),
    ("POST", "/social-links"),
    ("DELETE", "/social-links/1"),
    ("POST", "/achievements"),
    ("DELETE", "/achievements/1"),
    ("POST", "/upload"),
    ("DELETE", "/upload?file_path=projects/test.png"),
]


class TestAdminLogin:
    """
    Tests for POST /auth/login.
    """

    def test_login_success(
        self,
        unauthenticated_client,
        admin_credentials,
    ):
        response = unauthenticated_client.post(
            "/auth/login",
            json=admin_credentials,
        )

        assert response.status_code == 200

        data = response.json()
        assert data["token_type"] == "bearer"
        assert isinstance(data["access_token"], str)
        assert data["access_token"]
        assert data["expires_in"] > 0

        payload = jwt.decode(
            data["access_token"],
            TEST_JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
        )
        assert payload["sub"] == TEST_ADMIN_USERNAME
        assert payload["role"] == "admin"
        assert "exp" in payload
        assert "iat" in payload

    def test_login_wrong_password(
        self,
        unauthenticated_client,
    ):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": TEST_ADMIN_USERNAME,
                "password": "wrong-password",
            },
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_login_wrong_username(
        self,
        unauthenticated_client,
    ):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": "not-the-admin",
                "password": TEST_ADMIN_PASSWORD,
            },
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_login_fails_closed_when_secret_missing(
        self,
        unauthenticated_client,
        admin_credentials,
        monkeypatch,
    ):
        monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

        response = unauthenticated_client.post(
            "/auth/login",
            json=admin_credentials,
        )

        assert response.status_code == 500

    def test_login_fails_closed_when_password_hash_missing(
        self,
        unauthenticated_client,
        admin_credentials,
        monkeypatch,
    ):
        monkeypatch.delenv("ADMIN_PASSWORD_HASH", raising=False)

        response = unauthenticated_client.post(
            "/auth/login",
            json=admin_credentials,
        )

        assert response.status_code == 500


class TestProtectedRoutesRequireAuth:
    """
    Verify all protected routes across all 11 routers reject anonymous calls.
    """

    @pytest.mark.parametrize("method,path", PROTECTED_ENDPOINTS)
    def test_unauthenticated_request_returns_401(
        self,
        unauthenticated_client,
        method,
        path,
    ):
        response = unauthenticated_client.request(method, path)

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"


class TestTokenValidation:
    """
    Tests for JWT signature, algorithm, expiration, and claim validation.
    """

    def test_malformed_token_returns_401(
        self,
        unauthenticated_client,
    ):
        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": "Bearer not.a.valid.jwt"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_non_bearer_scheme_returns_401(
        self,
        unauthenticated_client,
    ):
        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": "Basic dXNlcjpwYXNz"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_tampered_signature_returns_401(
        self,
        unauthenticated_client,
    ):
        now = datetime.now(timezone.utc)
        wrong_secret_token = jwt.encode(
            {
                "sub": TEST_ADMIN_USERNAME,
                "role": "admin",
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(minutes=10)).timestamp()),
            },
            "wrong-signing-secret-that-is-32-bytes!",
            algorithm=JWT_ALGORITHM,
        )

        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": f"Bearer {wrong_secret_token}"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_expired_token_returns_401(
        self,
        unauthenticated_client,
    ):
        past = datetime.now(timezone.utc) - timedelta(minutes=5)
        expired_token = jwt.encode(
            {
                "sub": TEST_ADMIN_USERNAME,
                "role": "admin",
                "iat": int((past - timedelta(minutes=10)).timestamp()),
                "exp": int(past.timestamp()),
            },
            TEST_JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )

        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": f"Bearer {expired_token}"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_unsigned_alg_none_token_returns_401(
        self,
        unauthenticated_client,
    ):
        now = datetime.now(timezone.utc)
        header = (
            base64.urlsafe_b64encode(
                json.dumps({"alg": "none", "typ": "JWT"}).encode(),
            )
            .decode()
            .rstrip("=")
        )
        payload = (
            base64.urlsafe_b64encode(
                json.dumps(
                    {
                        "sub": TEST_ADMIN_USERNAME,
                        "role": "admin",
                        "iat": int(now.timestamp()),
                        "exp": int((now + timedelta(minutes=10)).timestamp()),
                    },
                ).encode(),
            )
            .decode()
            .rstrip("=")
        )
        unsigned_token = f"{header}.{payload}."

        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": f"Bearer {unsigned_token}"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_wrong_subject_token_returns_401(
        self,
        unauthenticated_client,
    ):
        now = datetime.now(timezone.utc)
        token = jwt.encode(
            {
                "sub": "other-user",
                "role": "admin",
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(minutes=10)).timestamp()),
            },
            TEST_JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )

        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": f"Bearer {token}"},
        )

        assert response.status_code == 401
        assert response.headers.get("www-authenticate") == "Bearer"

    def test_require_admin_fails_closed_when_secret_missing(
        self,
        client,
        monkeypatch,
    ):
        monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

        response = client.get("/contacts")

        assert response.status_code == 500


class TestAuthenticatedEndToEndFlow:
    """
    Tests end-to-end login and authenticated access to protected routes.
    """

    def test_login_and_manage_contacts_and_achievements(
        self,
        unauthenticated_client,
        admin_credentials,
    ):
        # 1. Public visitor submits a contact without credentials
        contact_payload = contact_factory(email="visitor@example.com")
        created_contact = unauthenticated_client.post(
            "/contacts",
            json=contact_payload,
        )
        assert created_contact.status_code == 201
        contact_id = created_contact.json()["id"]

        # 2. Anonymous user cannot read or delete contacts
        assert unauthenticated_client.get("/contacts").status_code == 401
        assert (
            unauthenticated_client.get(f"/contacts/{contact_id}").status_code
            == 401
        )
        assert (
            unauthenticated_client.delete(
                f"/contacts/{contact_id}",
            ).status_code
            == 401
        )

        # 3. Admin logs in and receives a JWT Bearer token
        login_res = unauthenticated_client.post(
            "/auth/login",
            json=admin_credentials,
        )
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 4. Admin can list, inspect, and delete the contact
        list_res = unauthenticated_client.get("/contacts", headers=headers)
        assert list_res.status_code == 200
        assert any(item["id"] == contact_id for item in list_res.json())

        get_res = unauthenticated_client.get(
            f"/contacts/{contact_id}",
            headers=headers,
        )
        assert get_res.status_code == 200
        assert get_res.json()["email"] == "visitor@example.com"

        del_res = unauthenticated_client.delete(
            f"/contacts/{contact_id}",
            headers=headers,
        )
        assert del_res.status_code == 204

        # 5. Admin can create and delete an achievement
        ach_res = unauthenticated_client.post(
            "/achievements",
            json=achievement_factory(title="Auth Verified Achievement"),
            headers=headers,
        )
        assert ach_res.status_code == 201
        ach_id = ach_res.json()["id"]

        del_ach = unauthenticated_client.delete(
            f"/achievements/{ach_id}",
            headers=headers,
        )
        assert del_ach.status_code == 204


class TestPublicEndpointsRemainAccessible:
    """
    Ensure public portfolio GET endpoints and POST /contacts require no auth.
    """

    def test_public_routes_accessible_without_auth(
        self,
        client,
        unauthenticated_client,
    ):
        # Seed personal info via authenticated admin client so /portfolio returns 200
        profile_res = client.post(
            "/personal-info",
            json=personal_info_factory(),
        )
        assert profile_res.status_code == 201

        public_get_paths = [
            "/",
            "/portfolio",
            "/personal-info",
            "/projects",
            "/projects/featured",
            "/skill-categories",
            "/experiences",
            "/educations",
            "/certificates",
            "/certificates/featured",
            "/social-links",
            "/social-links/featured",
            "/achievements",
            "/achievements/featured",
        ]

        for path in public_get_paths:
            res = unauthenticated_client.get(path)
            assert res.status_code == 200, f"Expected 200 for {path}, got {res.status_code}"

        # Public contact submission works without auth
        contact_res = unauthenticated_client.post(
            "/contacts",
            json=contact_factory(email="public-contact@example.com"),
        )
        assert contact_res.status_code == 201
