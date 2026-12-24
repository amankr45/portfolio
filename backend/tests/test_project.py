"""
Project API Tests.
"""

from tests.factories.project_factory import (
    project_factory,
)


class TestCreateProject:
    """
    Tests for creating projects.
    """

    def test_create_project(
        self,
        client,
    ):
        payload = project_factory()

        response = client.post(
            "/projects",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["title"] == payload["title"]
        assert data["code_name"] == payload["code_name"]
        assert len(data["technologies"]) == 2
        assert len(data["highlights"]) == 2

    def test_duplicate_project(
        self,
        client,
    ):
        payload = project_factory()

        first = client.post(
            "/projects",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/projects",
            json=payload,
        )

        assert second.status_code == 409


class TestGetProjects:
    """
    Tests for retrieving projects.
    """

    def test_get_projects(
        self,
        client,
    ):
        response = client.get(
            "/projects",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_project_by_id(
        self,
        client,
    ):
        created = client.post(
            "/projects",
            json=project_factory(
                code_name="portfolio-api",
            ),
        )

        project_id = created.json()["id"]

        response = client.get(
            f"/projects/{project_id}",
        )

        assert response.status_code == 200

        assert response.json()["id"] == project_id

    def test_get_featured_projects(
        self,
        client,
    ):
        client.post(
            "/projects",
            json=project_factory(
                code_name="featured-project",
            ),
        )

        response = client.get(
            "/projects/featured",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )


class TestDeleteProject:
    """
    Tests for deleting projects.
    """

    def test_delete_project(
        self,
        client,
    ):
        created = client.post(
            "/projects",
            json=project_factory(
                code_name="delete-project",
            ),
        )

        project_id = created.json()["id"]

        response = client.delete(
            f"/projects/{project_id}",
        )

        assert response.status_code == 204

    def test_delete_invalid_project(
        self,
        client,
    ):
        response = client.delete(
            "/projects/9999",
        )

        assert response.status_code == 404


class TestValidation:
    """
    Validation tests.
    """

    def test_invalid_github_url(
        self,
        client,
    ):
        payload = project_factory(
            github_url="invalid-url",
        )

        response = client.post(
            "/projects",
            json=payload,
        )

        assert response.status_code == 422

    def test_invalid_live_url(
        self,
        client,
    ):
        payload = project_factory(
            live_url="invalid-url",
        )

        response = client.post(
            "/projects",
            json=payload,
        )

        assert response.status_code == 422

    def test_invalid_image_url(
        self,
        client,
    ):
        payload = project_factory(
            image_url="invalid-url",
        )

        response = client.post(
            "/projects",
            json=payload,
        )

        assert response.status_code == 422

    def test_empty_title(
        self,
        client,
    ):
        payload = project_factory(
            title="",
        )

        response = client.post(
            "/projects",
            json=payload,
        )

        assert response.status_code == 422
