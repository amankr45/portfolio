"""
Skill API Tests.
"""

from tests.factories.skill_category_factory import (
    skill_category_factory,
)
from tests.factories.skill_factory import (
    skill_factory,
)


class TestCreateSkill:
    """
    Tests for creating skills.
    """

    def test_create_skill(
        self,
        client,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Backend",
            ),
        )

        category_id = category.json()["id"]

        response = client.post(
            f"/skill-categories/{category_id}/skills",
            json=skill_factory(),
        )

        assert response.status_code == 201

        data = response.json()

        assert data["name"] == "Python"

    def test_duplicate_skill(
        self,
        client,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Programming",
            ),
        )

        category_id = category.json()["id"]

        payload = skill_factory()

        first = client.post(
            f"/skill-categories/{category_id}/skills",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            f"/skill-categories/{category_id}/skills",
            json=payload,
        )

        assert second.status_code == 409


class TestGetSkills:
    """
    Tests for retrieving skills.
    """

    def test_get_skills(
        self,
        client,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="DevOps",
            ),
        )

        category_id = category.json()["id"]

        client.post(
            f"/skill-categories/{category_id}/skills",
            json=skill_factory(
                name="Docker",
            ),
        )

        response = client.get(
            f"/skill-categories/{category_id}/skills",
        )

        assert response.status_code == 200

        assert len(response.json()) == 1

    def test_empty_category(
        self,
        client,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Cloud",
            ),
        )

        category_id = category.json()["id"]

        response = client.get(
            f"/skill-categories/{category_id}/skills",
        )

        assert response.status_code == 200

        assert response.json() == []


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_category(
        self,
        client,
    ):
        response = client.post(
            "/skill-categories/9999/skills",
            json=skill_factory(),
        )

        assert response.status_code == 404

    def test_invalid_proficiency(
        self,
        client,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="AI",
            ),
        )

        category_id = category.json()["id"]

        response = client.post(
            f"/skill-categories/{category_id}/skills",
            json=skill_factory(
                proficiency=150,
            ),
        )

        assert response.status_code == 422
