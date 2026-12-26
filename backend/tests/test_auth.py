"""
Authentication and Route Protection Tests.
"""

from datetime import datetime, timedelta, timezone

import jwt
import pytest

from app.api import (
    achievement as achievement_api,
    auth as auth_api,
    certificate as certificate_api,
    contact as contact_api,
    education as education_api,
    experience as experience_api,
    personal_info as personal_info_api,
    project as project_api,
    skill as skill_api,
    skill_category as skill_category_api,
    social_link as social_link_api,
    upload as upload_api,
)
from app.core.auth import (
    authenticate_admin,
    create_access_token,
    require_admin,
)
from app.core.config import JWT_ALGORITHM
from tests.conftest import (
    TEST_ADMIN_PASSWORD,
    TEST_ADMIN_USERNAME,
    TEST_JWT_SECRET_KEY,
)
from tests.factories.contact_factory import contact_factory
from tests.factories.personal_info_factory import personal_info_factory
from tests.factories.project_factory import project_factory


class TestAuthLogin:
    def test_login_success(self, unauthenticated_client):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": TEST_ADMIN_USERNAME,
                "password": TEST_ADMIN_PASSWORD,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["token_type"] == "bearer"
        assert data["username"] == TEST_ADMIN_USERNAME
        assert data["access_token"]

        me_response = unauthenticated_client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {data['access_token']}"},
        )
        assert me_response.status_code == 200
        assert me_response.json()["username"] == TEST_ADMIN_USERNAME

    def test_login_invalid_credentials(self, unauthenticated_client):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": TEST_ADMIN_USERNAME,
                "password": "wrong-password",
            },
        )

        assert response.status_code == 401

    def test_expired_token_rejected(self, unauthenticated_client):
        expired_token, _ = create_access_token(
            subject=TEST_ADMIN_USERNAME,
            expires_delta=timedelta(minutes=-1),
        )
        response = unauthenticated_client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert response.status_code == 401

    def test_malformed_token_rejected(self, unauthenticated_client):
        response = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": "Bearer not.a.valid.jwt"},
        )
        assert response.status_code == 401

    def test_forged_token_with_fallback_secret_rejected(self, unauthenticated_client):
        now = datetime.now(timezone.utc)
        forged_token = jwt.encode(
            {
                "sub": "inert-test-marker",
                "role": "admin",
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(minutes=30)).timestamp()),
            },
            "untrusted-fallback-signing-secret-for-test",
            algorithm=JWT_ALGORITHM,
        )
        assert (
            unauthenticated_client.get(
                "/auth/me",
                headers={"Authorization": f"Bearer {forged_token}"},
            ).status_code
            == 401
        )
        assert (
            unauthenticated_client.get(
                "/contacts",
                headers={"Authorization": f"Bearer {forged_token}"},
            ).status_code
            == 401
        )

    def test_token_missing_admin_role_rejected(self, unauthenticated_client):
        now = datetime.now(timezone.utc)
        token_without_role = jwt.encode(
            {
                "sub": TEST_ADMIN_USERNAME,
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(minutes=30)).timestamp()),
            },
            TEST_JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )
        assert (
            unauthenticated_client.get(
                "/auth/me",
                headers={"Authorization": f"Bearer {token_without_role}"},
            ).status_code
            == 401
        )

    def test_token_with_mismatched_subject_rejected(self, unauthenticated_client):
        now = datetime.now(timezone.utc)
        wrong_sub_token = jwt.encode(
            {
                "sub": "inert-test-marker",
                "role": "admin",
                "iat": int(now.timestamp()),
                "exp": int((now + timedelta(minutes=30)).timestamp()),
            },
            TEST_JWT_SECRET_KEY,
            algorithm=JWT_ALGORITHM,
        )
        assert (
            unauthenticated_client.get(
                "/auth/me",
                headers={"Authorization": f"Bearer {wrong_sub_token}"},
            ).status_code
            == 401
        )

    @pytest.mark.parametrize(
        "missing_var",
        ["ADMIN_USERNAME", "ADMIN_PASSWORD_HASH", "JWT_SECRET_KEY"],
    )
    def test_fail_closed_when_auth_env_var_unset(
        self,
        unauthenticated_client,
        monkeypatch,
        missing_var,
    ):
        token, _ = create_access_token(subject=TEST_ADMIN_USERNAME)
        monkeypatch.delenv(missing_var, raising=False)

        login_resp = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": TEST_ADMIN_USERNAME,
                "password": TEST_ADMIN_PASSWORD,
            },
        )
        assert login_resp.status_code == 500

        me_resp = unauthenticated_client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert me_resp.status_code == 500

        contacts_resp = unauthenticated_client.get(
            "/contacts",
            headers={"Authorization": f"Bearer {token}"},
        )
        assert contacts_resp.status_code == 500


class TestRouteProtection:
    def test_all_routers_bind_fail_closed_auth_module(self):
        router_modules = [
            achievement_api,
            auth_api,
            certificate_api,
            contact_api,
            education_api,
            experience_api,
            personal_info_api,
            project_api,
            skill_api,
            skill_category_api,
            social_link_api,
            upload_api,
        ]
        for module in router_modules:
            assert module.require_admin is require_admin
        assert auth_api.authenticate_admin is authenticate_admin

    def test_public_endpoints_remain_accessible(self, unauthenticated_client):
        # Public portfolio read (returns 404 if profile not seeded yet, never 401)
        portfolio_resp = unauthenticated_client.get("/portfolio")
        assert portfolio_resp.status_code != 401

        # Public contact constraints
        constraints_resp = unauthenticated_client.get("/contacts/constraints")
        assert constraints_resp.status_code == 200

        # Public contact creation
        contact_resp = unauthenticated_client.post(
            "/contacts",
            json=contact_factory(email="public-visitor@example.com"),
        )
        assert contact_resp.status_code == 201

    def test_protected_endpoints_require_auth(self, unauthenticated_client):
        assert unauthenticated_client.get("/contacts/summary").status_code == 401
        assert unauthenticated_client.get("/contacts").status_code == 401
        assert unauthenticated_client.get("/contacts/1").status_code == 401
        assert unauthenticated_client.patch("/contacts/1", json={"status": "read"}).status_code == 401
        assert unauthenticated_client.delete("/contacts/1").status_code == 401

        assert unauthenticated_client.post("/personal-info", json=personal_info_factory()).status_code == 401
        assert unauthenticated_client.put("/personal-info", json={"tagline": "New"}).status_code == 401

        assert unauthenticated_client.post("/projects", json=project_factory()).status_code == 401
        assert unauthenticated_client.patch("/projects/1", json={"title": "Updated"}).status_code == 401
        assert unauthenticated_client.delete("/projects/1").status_code == 401

        assert unauthenticated_client.patch("/skill-categories/1", json={"name": "New"}).status_code == 401
        assert unauthenticated_client.patch("/skills/1", json={"name": "New"}).status_code == 401
        assert unauthenticated_client.delete("/skills/1").status_code == 401
        assert unauthenticated_client.patch("/experiences/1", json={"position": "Lead"}).status_code == 401
        assert unauthenticated_client.patch("/educations/1", json={"degree": "M.Tech"}).status_code == 401
        assert unauthenticated_client.patch("/certificates/1", json={"title": "Updated"}).status_code == 401
        assert unauthenticated_client.patch("/achievements/1", json={"title": "Updated"}).status_code == 401
        assert unauthenticated_client.patch("/social-links/1", json={"username": "aman"}).status_code == 401
        assert unauthenticated_client.get("/upload").status_code == 401
