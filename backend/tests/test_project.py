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


class TestProjectVisibility:
    """
    Tests for project is_published and DRAFT/ARCHIVED visibility guards.
    """

    def test_project_defaults_to_published(
        self,
        client,
    ):
        response = client.post(
            "/projects",
            json=project_factory(
                code_name="default-published-project",
                status="DEPLOYED",
            ),
        )
        assert response.status_code == 201
        assert response.json()["is_published"] is True

    def test_admin_get_projects_returns_draft_archived_and_unpublished(
        self,
        client,
    ):
        client.post(
            "/projects",
            json=project_factory(
                code_name="vis-published",
                status="DEPLOYED",
                is_published=True,
                featured=True,
                display_order=1,
            ),
        )
        client.post(
            "/projects",
            json=project_factory(
                code_name="vis-unpublished",
                status="DEPLOYED",
                is_published=False,
                featured=True,
                display_order=2,
            ),
        )
        client.post(
            "/projects",
            json=project_factory(
                code_name="vis-draft",
                status="DRAFT",
                is_published=True,
                featured=True,
                display_order=3,
            ),
        )
        client.post(
            "/projects",
            json=project_factory(
                code_name="vis-archived",
                status="ARCHIVED",
                is_published=True,
                featured=True,
                display_order=4,
            ),
        )

        # Admin GET /projects returns all 4 records
        admin_res = client.get("/projects")
        assert admin_res.status_code == 200
        assert [p["code_name"] for p in admin_res.json()] == [
            "vis-published",
            "vis-unpublished",
            "vis-draft",
            "vis-archived",
        ]

        # Public GET /projects/featured returns only published non-draft/non-archived featured
        featured_res = client.get("/projects/featured")
        assert featured_res.status_code == 200
        assert [p["code_name"] for p in featured_res.json()] == [
            "vis-published",
        ]

    def test_patch_is_published_toggles_public_visibility(
        self,
        client,
    ):
        created = client.post(
            "/projects",
            json=project_factory(
                code_name="toggle-publish-proj",
                status="DEPLOYED",
                is_published=False,
                featured=True,
            ),
        )
        assert created.status_code == 201
        project_id = created.json()["id"]
        assert created.json()["is_published"] is False

        # Excluded from /projects/featured while unpublished
        assert client.get("/projects/featured").json() == []

        # Publish via PATCH
        patched = client.patch(
            f"/projects/{project_id}",
            json={"is_published": True},
        )
        assert patched.status_code == 200
        assert patched.json()["is_published"] is True

        # Now visible on /projects/featured
        featured_codes = [p["code_name"] for p in client.get("/projects/featured").json()]
        assert featured_codes == ["toggle-publish-proj"]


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