"""
Achievement API Tests.
"""

from tests.factories.achievement_factory import (
    achievement_factory,
)


class TestCreateAchievement:
    """
    Tests for creating achievements.
    """

    def test_create_achievement(
        self,
        client,
    ):
        payload = achievement_factory()

        response = client.post(
            "/achievements",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["title"] == payload["title"]
        assert (
            data["description"]
            == payload["description"]
        )

    def test_duplicate_achievement(
        self,
        client,
    ):
        payload = achievement_factory()

        first = client.post(
            "/achievements",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/achievements",
            json=payload,
        )

        assert second.status_code == 409


class TestGetAchievement:
    """
    Tests for retrieving achievements.
    """

    def test_get_achievements(
        self,
        client,
    ):
        response = client.get(
            "/achievements",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_achievement_by_id(
        self,
        client,
    ):
        created = client.post(
            "/achievements",
            json=achievement_factory(
                title="Best Developer Award",
            ),
        )

        achievement_id = created.json()["id"]

        response = client.get(
            f"/achievements/{achievement_id}",
        )

        assert response.status_code == 200

        assert (
            response.json()["id"]
            == achievement_id
        )

    def test_get_featured_achievements(
        self,
        client,
    ):
        client.post(
            "/achievements",
            json=achievement_factory(
                title="Featured Achievement",
            ),
        )

        response = client.get(
            "/achievements/featured",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )


class TestDeleteAchievement:
    """
    Tests for deleting achievements.
    """

    def test_delete_achievement(
        self,
        client,
    ):
        created = client.post(
            "/achievements",
            json=achievement_factory(
                title="Delete Achievement",
            ),
        )

        achievement_id = created.json()["id"]

        response = client.delete(
            f"/achievements/{achievement_id}",
        )

        assert response.status_code == 204

    def test_delete_invalid_achievement(
        self,
        client,
    ):
        response = client.delete(
            "/achievements/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_image_url(
        self,
        client,
    ):
        payload = achievement_factory(
            image_url="invalid-url",
        )

        response = client.post(
            "/achievements",
            json=payload,
        )

        assert response.status_code == 422

    def test_empty_title(
        self,
        client,
    ):
        payload = achievement_factory(
            title="",
        )

        response = client.post(
            "/achievements",
            json=payload,
        )

        assert response.status_code == 422