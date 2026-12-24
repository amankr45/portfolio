"""
Education API Tests.
"""

from tests.factories.education_factory import (
    education_factory,
)


class TestCreateEducation:
    """
    Tests for creating education records.
    """

    def test_create_education(
        self,
        client,
    ):
        payload = education_factory()

        response = client.post(
            "/educations",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["institution_name"] == payload["institution_name"]
        assert data["degree"] == payload["degree"]

    def test_duplicate_education(
        self,
        client,
    ):
        payload = education_factory()

        first = client.post(
            "/educations",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/educations",
            json=payload,
        )

        assert second.status_code == 409


class TestGetEducation:
    """
    Tests for retrieving education records.
    """

    def test_get_educations(
        self,
        client,
    ):
        response = client.get(
            "/educations",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_education_by_id(
        self,
        client,
    ):
        created = client.post(
            "/educations",
            json=education_factory(
                institution_name="XYZ University",
            ),
        )

        education_id = created.json()["id"]

        response = client.get(
            f"/educations/{education_id}",
        )

        assert response.status_code == 200

        assert response.json()["id"] == education_id


class TestDeleteEducation:
    """
    Tests for deleting education records.
    """

    def test_delete_education(
        self,
        client,
    ):
        created = client.post(
            "/educations",
            json=education_factory(
                institution_name="Delete University",
            ),
        )

        education_id = created.json()["id"]

        response = client.delete(
            f"/educations/{education_id}",
        )

        assert response.status_code == 204

    def test_invalid_education(
        self,
        client,
    ):
        response = client.delete(
            "/educations/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_institution_logo(
        self,
        client,
    ):
        payload = education_factory(
            institution_logo="invalid-url",
        )

        response = client.post(
            "/educations",
            json=payload,
        )

        assert response.status_code == 422
