"""
Project API Tests.
"""

from sqlalchemy import event, func, select

from app.models.project import Project
from app.models.project_highlight import ProjectHighlight
from app.models.project_technology import ProjectTechnology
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
        assert response.json() == {
            "error": "Project not found.",
            "details": None,
        }

    def test_delete_project_single_query_and_cascades_children(
        self,
        client,
        db_session,
    ):
        created = client.post(
            "/projects",
            json=project_factory(
                code_name="cascade-delete-project",
                technologies=[
                    {"technology": "Python"},
                    {"technology": "FastAPI"},
                    {"technology": "PostgreSQL"},
                ],
                highlights=[
                    {"highlight": "Single-query delete"},
                    {"highlight": "Database cascade cleanup"},
                ],
            ),
        )
        assert created.status_code == 201
        project_id = created.json()["id"]

        db_session.expunge_all()

        executed_statements: list[str] = []

        def _count_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            executed_statements.append(statement)

        bind = db_session.get_bind()
        event.listen(bind, "before_cursor_execute", _count_queries)
        try:
            response = client.delete(f"/projects/{project_id}")
        finally:
            event.remove(bind, "before_cursor_execute", _count_queries)

        assert response.status_code == 204
        assert len(executed_statements) == 1
        assert executed_statements[0].lstrip().upper().startswith("DELETE FROM PROJECTS")

        remaining_projects = db_session.execute(
            select(func.count()).select_from(Project).where(Project.id == project_id)
        ).scalar_one()
        remaining_technologies = db_session.execute(
            select(func.count())
            .select_from(ProjectTechnology)
            .where(ProjectTechnology.project_id == project_id)
        ).scalar_one()
        remaining_highlights = db_session.execute(
            select(func.count())
            .select_from(ProjectHighlight)
            .where(ProjectHighlight.project_id == project_id)
        ).scalar_one()

        assert remaining_projects == 0
        assert remaining_technologies == 0
        assert remaining_highlights == 0

        missing_statements: list[str] = []

        def _count_missing_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            missing_statements.append(statement)

        event.listen(bind, "before_cursor_execute", _count_missing_queries)
        try:
            missing = client.delete(f"/projects/{project_id}")
        finally:
            event.remove(bind, "before_cursor_execute", _count_missing_queries)

        assert missing.status_code == 404
        assert missing.json() == {
            "error": "Project not found.",
            "details": None,
        }
        assert len(missing_statements) == 1

    def test_patch_project_removes_orphaned_children(
        self,
        client,
        db_session,
    ):
        created = client.post(
            "/projects",
            json=project_factory(
                code_name="orphan-cleanup-project",
                technologies=[
                    {"technology": "OldTech1"},
                    {"technology": "OldTech2"},
                ],
                highlights=[
                    {"highlight": "Old highlight 1"},
                    {"highlight": "Old highlight 2"},
                ],
            ),
        )
        assert created.status_code == 201
        project_id = created.json()["id"]

        patched = client.patch(
            f"/projects/{project_id}",
            json={
                "technologies": [{"technology": "NewTech"}],
                "highlights": [{"highlight": "New highlight"}],
            },
        )
        assert patched.status_code == 200

        db_session.expunge_all()

        technologies = db_session.execute(
            select(ProjectTechnology.technology).where(
                ProjectTechnology.project_id == project_id
            )
        ).scalars().all()
        highlights = db_session.execute(
            select(ProjectHighlight.highlight).where(
                ProjectHighlight.project_id == project_id
            )
        ).scalars().all()

        assert technologies == ["NewTech"]
        assert highlights == ["New highlight"]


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