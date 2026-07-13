"""
Social Link API Tests.
"""

from tests.factories.social_link_factory import (
    social_link_factory,
)


class TestCreateSocialLink:
    """
    Tests for creating social links.
    """

    def test_create_social_link(
        self,
        client,
    ):
        payload = social_link_factory()

        response = client.post(
            "/social-links",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["platform"] == payload["platform"]
        assert data["url"] == payload["url"]

    def test_duplicate_social_link(
        self,
        client,
    ):
        payload = social_link_factory()

        first = client.post(
            "/social-links",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/social-links",
            json=payload,
        )

        assert second.status_code == 409


class TestGetSocialLinks:
    """
    Tests for retrieving social links.
    """

    def test_get_social_links(
        self,
        client,
    ):
        response = client.get(
            "/social-links",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_social_link_by_id(
        self,
        client,
    ):
        created = client.post(
            "/social-links",
            json=social_link_factory(
                platform="LinkedIn",
            ),
        )

        social_link_id = created.json()["id"]

        response = client.get(
            f"/social-links/{social_link_id}",
        )

        assert response.status_code == 200

        assert (
            response.json()["id"]
            == social_link_id
        )

    def test_get_featured_social_links(
        self,
        client,
    ):
        client.post(
            "/social-links",
            json=social_link_factory(
                platform="Twitter",
            ),
        )

        response = client.get(
            "/social-links/featured",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )


class TestDeleteSocialLink:
    """
    Tests for deleting social links.
    """

    def test_delete_social_link(
        self,
        client,
    ):
        created = client.post(
            "/social-links",
            json=social_link_factory(
                platform="Instagram",
            ),
        )

        social_link_id = created.json()["id"]

        response = client.delete(
            f"/social-links/{social_link_id}",
        )

        assert response.status_code == 204

    def test_delete_invalid_social_link(
        self,
        client,
    ):
        response = client.delete(
            "/social-links/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_url(
        self,
        client,
    ):
        payload = social_link_factory(
            url="invalid-url",
        )

        response = client.post(
            "/social-links",
            json=payload,
        )

        assert response.status_code == 422

    def test_empty_platform(
        self,
        client,
    ):
        payload = social_link_factory(
            platform="",
        )

        response = client.post(
            "/social-links",
            json=payload,
        )

        assert response.status_code == 422