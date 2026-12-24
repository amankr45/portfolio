"""
Contact API Tests.
"""

from tests.factories.contact_factory import (
    contact_factory,
)


class TestCreateContact:
    """
    Tests for creating contacts.
    """

    def test_create_contact(
        self,
        client,
    ):
        payload = contact_factory()

        response = client.post(
            "/contacts",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["name"] == payload["name"]
        assert data["email"] == payload["email"]
        assert data["subject"] == payload["subject"]
        assert data["message"] == payload["message"]

    def test_duplicate_contact(
        self,
        client,
    ):
        payload = contact_factory(
            email="duplicate@example.com",
        )

        first = client.post(
            "/contacts",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/contacts",
            json=payload,
        )

        assert second.status_code == 409


class TestGetContact:
    """
    Tests for retrieving contacts.
    """

    def test_get_contacts(
        self,
        client,
    ):
        response = client.get(
            "/contacts",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_invalid_contact(
        self,
        client,
    ):
        response = client.get(
            "/contacts/9999",
        )

        assert response.status_code == 404


class TestContactConstraintsAndValidation:
    """
    Tests for contact constraints endpoint and 422 field_errors normalization.
    """

    def test_get_contact_constraints(
        self,
        client,
    ):
        response = client.get(
            "/contacts/constraints",
        )

        assert response.status_code == 200
        assert response.json() == {
            "name": {"min_length": 2, "max_length": 100},
            "email": {"min_length": None, "max_length": None},
            "subject": {"min_length": 5, "max_length": 255},
            "message": {"min_length": 10, "max_length": 2000},
        }

    def test_create_contact_validation_returns_field_errors(
        self,
        client,
    ):
        response = client.post(
            "/contacts",
            json={
                "name": "A",
                "email": "not-an-email",
                "subject": "Hi",
                "message": "Too short",
            },
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"] == "Request validation failed"
        assert isinstance(body["details"], list)
        assert len(body["details"]) == 4
        assert body["field_errors"] == {
            "name": "Must be at least 2 characters.",
            "email": "Please enter a valid email address.",
            "subject": "Must be at least 5 characters.",
            "message": "Must be at least 10 characters.",
        }

    def test_create_contact_missing_and_too_long_fields(
        self,
        client,
    ):
        response = client.post(
            "/contacts",
            json={
                "name": "A" * 101,
                "email": "valid@example.com",
            },
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"] == "Request validation failed"
        assert isinstance(body["details"], list)
        assert body["field_errors"]["name"] == "Must be at most 100 characters."
        assert body["field_errors"]["subject"] == "This field is required."
        assert body["field_errors"]["message"] == "This field is required."