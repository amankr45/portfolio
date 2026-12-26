"""
Skill Category API Tests.
"""

from sqlalchemy import event, func, select

from app.models.skill import Skill
from app.models.skill_category import SkillCategory
from tests.factories.skill_category_factory import (
    skill_category_factory,
)
from tests.factories.skill_factory import (
    skill_factory,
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
        assert response.json() == {
            "error": "Skill category not found.",
            "details": None,
        }

    def test_delete_category_single_query_and_cascades_skills(
        self,
        client,
        db_session,
    ):
        created = client.post(
            "/skill-categories",
            json=skill_category_factory(
                name="Cascade Skills Category",
            ),
        )
        assert created.status_code == 201
        category_id = created.json()["id"]

        for idx, skill_name in enumerate(("Python", "SQLAlchemy", "PostgreSQL"), start=1):
            skill_resp = client.post(
                f"/skill-categories/{category_id}/skills",
                json=skill_factory(
                    name=skill_name,
                    proficiency=85,
                    display_order=idx,
                ),
            )
            assert skill_resp.status_code == 201

        db_session.expunge_all()

        executed_statements: list[str] = []

        def _count_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            executed_statements.append(statement)

        bind = db_session.get_bind()
        event.listen(bind, "before_cursor_execute", _count_queries)
        try:
            response = client.delete(f"/skill-categories/{category_id}")
        finally:
            event.remove(bind, "before_cursor_execute", _count_queries)

        assert response.status_code == 204
        assert len(executed_statements) == 1
        assert executed_statements[0].lstrip().upper().startswith(
            "DELETE FROM SKILL_CATEGORIES"
        )

        remaining_categories = db_session.execute(
            select(func.count())
            .select_from(SkillCategory)
            .where(SkillCategory.id == category_id)
        ).scalar_one()
        remaining_skills = db_session.execute(
            select(func.count())
            .select_from(Skill)
            .where(Skill.category_id == category_id)
        ).scalar_one()

        assert remaining_categories == 0
        assert remaining_skills == 0

        missing_statements: list[str] = []

        def _count_missing_queries(_conn, _cursor, statement, _parameters, _context, _executemany):
            missing_statements.append(statement)

        event.listen(bind, "before_cursor_execute", _count_missing_queries)
        try:
            missing = client.delete(f"/skill-categories/{category_id}")
        finally:
            event.remove(bind, "before_cursor_execute", _count_missing_queries)

        assert missing.status_code == 404
        assert missing.json() == {
            "error": "Skill category not found.",
            "details": None,
        }
        assert len(missing_statements) == 1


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