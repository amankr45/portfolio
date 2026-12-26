"""
Authentication and Route Protection Tests.
"""

from app.core import config
from app.core.security import create_access_token
from tests.factories.contact_factory import contact_factory
from tests.factories.personal_info_factory import personal_info_factory
from tests.factories.project_factory import project_factory


class TestAuthLogin:
    def test_login_success(self, unauthenticated_client):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": config.ADMIN_USERNAME,
                "password": config.ADMIN_PASSWORD,
            },
        )

        assert response.status_code == 200
        data = response.json()
        assert data["token_type"] == "bearer"
        assert data["username"] == config.ADMIN_USERNAME
        assert data["access_token"]

        me_response = unauthenticated_client.get(
            "/auth/me",
            headers={"Authorization": f"Bearer {data['access_token']}"},
        )
        assert me_response.status_code == 200
        assert me_response.json()["username"] == config.ADMIN_USERNAME

    def test_login_invalid_credentials(self, unauthenticated_client):
        response = unauthenticated_client.post(
            "/auth/login",
            json={
                "username": config.ADMIN_USERNAME,
                "password": "wrong-password",
            },
        )

        assert response.status_code == 401

    def test_expired_token_rejected(self, unauthenticated_client):
        expired_token = create_access_token(subject="admin", expires_minutes=-1)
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


class TestRouteProtection:
    def test_public_endpoints_remain_accessible(self, unauthenticated_client):
        # Public portfolio read (returns 404 if profile not seeded yet, never 401)
        portfolio_resp = unauthenticated_client.get("/portfolio")
        assert portfolio_resp.status_code != 401

        # Public contact creation
        contact_resp = unauthenticated_client.post(
            "/contacts",
            json=contact_factory(email="public-visitor@example.com"),
        )
        assert contact_resp.status_code == 201

    def test_protected_endpoints_require_auth(self, unauthenticated_client):
        assert unauthenticated_client.get("/contacts/summary").status_code == 401
        assert unauthenticated_client.get("/contacts/export").status_code == 401
        assert (
            unauthenticated_client.post(
                "/contacts/bulk-status",
                json={"contact_ids": [1], "status": "read"},
            ).status_code
            == 401
        )
        assert (
            unauthenticated_client.post(
                "/contacts/bulk-delete",
                json={"contact_ids": [1]},
            ).status_code
            == 401
        )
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
