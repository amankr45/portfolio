"""
Experience API Tests.
"""

from tests.factories.experience_factory import (
    experience_factory,
)


class TestCreateExperience:
    """
    Tests for creating experiences.
    """

    def test_create_experience(
        self,
        client,
    ):
        payload = experience_factory()

        response = client.post(
            "/experiences",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["company_name"] == payload["company_name"]
        assert data["position"] == payload["position"]

    def test_duplicate_experience(
        self,
        client,
    ):
        payload = experience_factory()

        first = client.post(
            "/experiences",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/experiences",
            json=payload,
        )

        assert second.status_code == 409


class TestGetExperience:
    """
    Tests for retrieving experiences.
    """

    def test_get_experiences(
        self,
        client,
    ):
        response = client.get(
            "/experiences",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_experience_by_id(
        self,
        client,
    ):
        created = client.post(
            "/experiences",
            json=experience_factory(
                company_name="Google",
            ),
        )

        experience_id = created.json()["id"]

        response = client.get(
            f"/experiences/{experience_id}",
        )

        assert response.status_code == 200

        assert response.json()["id"] == experience_id


class TestDeleteExperience:
    """
    Tests for deleting experiences.
    """

    def test_delete_experience(
        self,
        client,
    ):
        created = client.post(
            "/experiences",
            json=experience_factory(
                company_name="Microsoft",
            ),
        )

        experience_id = created.json()["id"]

        response = client.delete(
            f"/experiences/{experience_id}",
        )

        assert response.status_code == 204

    def test_invalid_experience(
        self,
        client,
    ):
        response = client.delete(
            "/experiences/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_company_logo(
        self,
        client,
    ):
        payload = experience_factory(
            company_logo="invalid-url",
        )

        response = client.post(
            "/experiences",
            json=payload,
        )

        assert response.status_code == 422
