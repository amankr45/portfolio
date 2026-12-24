"""
Skill API Tests.
"""

from contextlib import contextmanager

from sqlalchemy import event

from tests.factories.skill_category_factory import (
    skill_category_factory,
)
from tests.factories.skill_factory import (
    skill_factory,
)


@contextmanager
def capture_sql_queries(db_session):
    """
    Capture SQL statements executed on the test session's engine.
    """

    engine = db_session.get_bind().engine
    queries: list[str] = []

    def before_cursor_execute(
        conn,
        cursor,
        statement,
        parameters,
        context,
        executemany,
    ):
        queries.append(statement)

    event.listen(
        engine,
        "before_cursor_execute",
        before_cursor_execute,
    )
    try:
        yield queries
    finally:
        event.remove(
            engine,
            "before_cursor_execute",
            before_cursor_execute,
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


class TestSkillQueryCount:
    """
    Query-count regression tests for skill endpoints.
    """

    def test_get_skills_query_count(
        self,
        client,
        db_session,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Backend Query Count",
            ),
        )
        category_id = category.json()["id"]

        for index, name in enumerate(
            ["Python", "FastAPI", "SQLAlchemy", "PostgreSQL", "Docker"]
        ):
            created = client.post(
                f"/skill-categories/{category_id}/skills",
                json=skill_factory(
                    name=name,
                    display_order=index,
                ),
            )
            assert created.status_code == 201

        db_session.expunge_all()

        with capture_sql_queries(db_session) as queries:
            response = client.get(
                f"/skill-categories/{category_id}/skills",
            )

        assert response.status_code == 200
        assert len(response.json()) == 5
        assert len(queries) <= 2, f"Expected <= 2 queries, got {len(queries)}: {queries}"

    def test_post_skill_query_count(
        self,
        client,
        db_session,
    ):
        category = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Frontend Query Count",
            ),
        )
        category_id = category.json()["id"]

        for index, name in enumerate(
            ["TypeScript", "React", "Next.js", "Tailwind", "Vite"]
        ):
            created = client.post(
                f"/skill-categories/{category_id}/skills",
                json=skill_factory(
                    name=name,
                    display_order=index,
                ),
            )
            assert created.status_code == 201

        db_session.expunge_all()

        with capture_sql_queries(db_session) as queries:
            response = client.post(
                f"/skill-categories/{category_id}/skills",
                json=skill_factory(
                    name="GraphQL",
                    display_order=5,
                ),
            )

        assert response.status_code == 201
        assert response.json()["name"] == "GraphQL"
        assert len(queries) <= 4, f"Expected <= 4 queries, got {len(queries)}: {queries}"

    def test_get_skills_missing_category_returns_404(
        self,
        client,
    ):
        response = client.get(
            "/skill-categories/9999/skills",
        )

        assert response.status_code == 404
        assert response.json()["error"] == "Skill category not found."
