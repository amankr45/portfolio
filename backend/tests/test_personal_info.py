"""
Personal Information API Tests.
"""

from tests.factories.personal_info_factory import (
    personal_info_factory,
)


class TestCreatePersonalInfo:
    """
    Tests for creating profile.
    """

    def test_create_profile(
        self,
        client,
    ):
        payload = personal_info_factory()

        response = client.post(
            "/personal-info",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["name"] == payload["name"]
        assert data["email"] == payload["email"]

    def test_duplicate_profile(
        self,
        client,
    ):
        payload = personal_info_factory()

        first = client.post(
            "/personal-info",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/personal-info",
            json=payload,
        )

        assert second.status_code == 409


class TestGetPersonalInfo:
    """
    Tests for retrieving profile.
    """

    def test_get_profile(
        self,
        client,
    ):
        payload = personal_info_factory(
            email="profile@example.com",
        )

        client.post(
            "/personal-info",
            json=payload,
        )

        response = client.get(
            "/personal-info",
        )

        assert response.status_code == 200

        assert response.json()["email"] == payload["email"]


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_email(
        self,
        client,
    ):
        payload = personal_info_factory(
            email="invalid-email",
        )

        response = client.post(
            "/personal-info",
            json=payload,
        )

        assert response.status_code == 422

    def test_invalid_github_url(
        self,
        client,
    ):
        payload = personal_info_factory(
            github="abc",
        )

        response = client.post(
            "/personal-info",
            json=payload,
        )

        assert response.status_code == 422


    def test_invalid_linkedin_url(
        self,
        client,
    ):
        payload = personal_info_factory(
            linkedin="invalid-url",
        )

        response = client.post(
            "/personal-info",
            json=payload,
        )

        assert response.status_code == 422


    def test_invalid_resume_url(
        self,
        client,
    ):
        payload = personal_info_factory(
            resume_url="invalid-url",
        )

        response = client.post(
            "/personal-info",
            json=payload,
        )

        assert response.status_code == 422