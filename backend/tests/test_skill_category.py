"""
Skill Category API Tests.
"""

from tests.factories.skill_category_factory import (
    skill_category_factory,
)


class TestCreateSkillCategory:
    """
    Tests for creating skill categories.
    """

    def test_create_category(
        self,
        client,
    ):
        payload = skill_category_factory()

        response = client.post(
            "/skill-categories",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["name"] == payload["name"]
        assert data["display_order"] == payload["display_order"]

    def test_duplicate_category(
        self,
        client,
    ):
        payload = skill_category_factory(
            name="Frontend",
        )

        first = client.post(
            "/skill-categories",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/skill-categories",
            json=payload,
        )

        assert second.status_code == 409


class TestGetSkillCategory:
    """
    Tests for retrieving skill categories.
    """

    def test_get_categories(
        self,
        client,
    ):
        response = client.get(
            "/skill-categories",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_category_by_id(
        self,
        client,
    ):
        payload = skill_category_factory(
            name="DevOps",
        )

        created = client.post(
            "/skill-categories",
            json=payload,
        )

        category_id = created.json()["id"]

        response = client.get(
            f"/skill-categories/{category_id}",
        )

        assert response.status_code == 200

        assert response.json()["id"] == category_id

    def test_invalid_category(
        self,
        client,
    ):
        response = client.get(
            "/skill-categories/9999",
        )

        assert response.status_code == 404


class TestDeleteSkillCategory:
    """
    Tests for deleting categories.
    """

    def test_delete_category(
        self,
        client,
    ):
        payload = skill_category_factory(
            name="Testing",
        )

        created = client.post(
            "/skill-categories",
            json=payload,
        )

        category_id = created.json()["id"]

        response = client.delete(
            f"/skill-categories/{category_id}",
        )

        assert response.status_code == 204

    def test_delete_invalid_category(
        self,
        client,
    ):
        response = client.delete(
            "/skill-categories/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_empty_name(
        self,
        client,
    ):
        payload = skill_category_factory(
            name="",
        )

        response = client.post(
            "/skill-categories",
            json=payload,
        )

        assert response.status_code == 422
