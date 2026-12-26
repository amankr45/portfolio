"""
Tests for REST Update Endpoints, Skill Delete, Contact Patch, and File Uploads.
"""

from io import BytesIO

from sqlalchemy import event

from tests.factories.achievement_factory import achievement_factory
from tests.factories.certificate_factory import certificate_factory
from tests.factories.contact_factory import contact_factory
from tests.factories.education_factory import education_factory
from tests.factories.experience_factory import experience_factory
from tests.factories.personal_info_factory import personal_info_factory
from tests.factories.project_factory import project_factory
from tests.factories.skill_category_factory import skill_category_factory
from tests.factories.skill_factory import skill_factory
from tests.factories.social_link_factory import social_link_factory


class TestPersonalInfoUpdate:
    def test_update_personal_info(self, client):
        client.post("/personal-info", json=personal_info_factory())

        response = client.put(
            "/personal-info",
            json={
                "tagline": "Updated Tagline",
                "resume_url": "https://example.com/updated-resume.pdf",
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["tagline"] == "Updated Tagline"
        assert data["resume_url"] == "https://example.com/updated-resume.pdf"

    def test_update_personal_info_missing_returns_404(self, client):
        response = client.put("/personal-info", json={"tagline": "Nope"})
        assert response.status_code == 404

    def test_update_personal_info_invalid_email_returns_422(self, client):
        client.post("/personal-info", json=personal_info_factory())
        response = client.put("/personal-info", json={"email": "not-an-email"})
        assert response.status_code == 422


class TestProjectUpdate:
    def test_patch_project_fields_and_relations(self, client):
        created = client.post("/projects", json=project_factory(code_name="PROJECT_PATCH"))
        assert created.status_code == 201
        project_id = created.json()["id"]

        response = client.patch(
            f"/projects/{project_id}",
            json={
                "title": "Updated Portfolio Site",
                "featured": True,
                "status": "DEPLOYED",
                "image_url": "https://example.com/uploads/projects/new.png",
                "technologies": [{"technology": "FastAPI"}, {"technology": "React"}],
                "highlights": [{"highlight": "Zero-downtime deploy"}],
            },
        )
        assert response.status_code == 200
        data = response.json()
        assert data["title"] == "Updated Portfolio Site"
        assert data["featured"] is True
        assert data["status"] == "DEPLOYED"
        assert data["image_url"] == "https://example.com/uploads/projects/new.png"
        assert [t["technology"] for t in data["technologies"]] == ["FastAPI", "React"]
        assert [h["highlight"] for h in data["highlights"]] == ["Zero-downtime deploy"]

    def test_patch_missing_project_returns_404(self, client):
        response = client.patch("/projects/99999", json={"title": "Missing Project"})
        assert response.status_code == 404

    def test_patch_title_only_with_unchanged_children_query_count_and_stable_ids(
        self,
        client,
        db_session,
    ):
        payload = project_factory(
            code_name="PROJECT_BENCH",
            technologies=[
                {"technology": "Python"},
                {"technology": "FastAPI"},
                {"technology": "SQLAlchemy"},
                {"technology": "React"},
                {"technology": "PostgreSQL"},
            ],
            highlights=[
                {"highlight": "Sub-50ms API responses"},
                {"highlight": "Repository pattern"},
                {"highlight": "Automated CI/CD"},
                {"highlight": "Dockerized deployment"},
            ],
        )
        created = client.post("/projects", json=payload)
        assert created.status_code == 201
        created_data = created.json()
        project_id = created_data["id"]
        original_tech_ids = [t["id"] for t in created_data["technologies"]]
        original_highlight_ids = [h["id"] for h in created_data["highlights"]]

        executed_sql: list[str] = []
        bind = db_session.get_bind()

        def capture_sql(conn, cursor, statement, parameters, context, executemany):
            executed_sql.append(statement.strip())

        event.listen(bind, "before_cursor_execute", capture_sql)
        try:
            full_patch_payload = {
                **payload,
                "title": "Updated Benchmark Title",
            }
            response = client.patch(
                f"/projects/{project_id}",
                json=full_patch_payload,
            )
        finally:
            event.remove(bind, "before_cursor_execute", capture_sql)

        assert response.status_code == 200
        updated_data = response.json()
        assert updated_data["title"] == "Updated Benchmark Title"
        assert [t["id"] for t in updated_data["technologies"]] == original_tech_ids
        assert [h["id"] for h in updated_data["highlights"]] == original_highlight_ids
        assert len(executed_sql) <= 4, f"Expected <= 4 SQL statements, got {len(executed_sql)}: {executed_sql}"
        assert sum(1 for sql in executed_sql if sql.upper().startswith("SELECT")) == 3
        assert sum(1 for sql in executed_sql if sql.upper().startswith("UPDATE")) == 1
        assert not any(
            sql.upper().startswith(("INSERT", "DELETE")) for sql in executed_sql
        ), f"Unexpected INSERT/DELETE statements: {executed_sql}"

    def test_patch_incremental_child_edits_preserve_untouched_ids(
        self,
        client,
        db_session,
    ):
        payload = project_factory(
            code_name="PROJECT_DIFF_CHILDREN",
            technologies=[
                {"technology": "Python"},
                {"technology": "FastAPI"},
                {"technology": "React"},
            ],
            highlights=[
                {"highlight": "First highlight"},
                {"highlight": "Second highlight"},
                {"highlight": "Third highlight"},
            ],
        )
        created = client.post("/projects", json=payload)
        assert created.status_code == 201
        created_data = created.json()
        project_id = created_data["id"]
        tech_ids_by_name = {t["technology"]: t["id"] for t in created_data["technologies"]}
        original_highlight_ids = [h["id"] for h in created_data["highlights"]]

        executed_sql: list[str] = []
        bind = db_session.get_bind()

        def capture_sql(conn, cursor, statement, parameters, context, executemany):
            executed_sql.append(statement.strip())

        # Add one technology and edit one highlight in place
        event.listen(bind, "before_cursor_execute", capture_sql)
        try:
            response = client.patch(
                f"/projects/{project_id}",
                json={
                    "technologies": [
                        {"technology": "Python"},
                        {"technology": "FastAPI"},
                        {"technology": "React"},
                        {"technology": "Docker"},
                    ],
                    "highlights": [
                        {"highlight": "First highlight"},
                        {"highlight": "Second highlight updated"},
                        {"highlight": "Third highlight"},
                    ],
                },
            )
        finally:
            event.remove(bind, "before_cursor_execute", capture_sql)

        assert response.status_code == 200
        data = response.json()
        assert [t["technology"] for t in data["technologies"]] == [
            "Python",
            "FastAPI",
            "React",
            "Docker",
        ]
        # Existing technologies retain their IDs
        for tech in data["technologies"][:3]:
            assert tech["id"] == tech_ids_by_name[tech["technology"]]
        # All highlights retain their IDs (in-place update)
        assert [h["id"] for h in data["highlights"]] == original_highlight_ids
        assert [h["highlight"] for h in data["highlights"]] == [
            "First highlight",
            "Second highlight updated",
            "Third highlight",
        ]
        assert sum(1 for sql in executed_sql if sql.upper().startswith("INSERT")) == 1
        assert sum(1 for sql in executed_sql if sql.upper().startswith("UPDATE")) == 1
        assert not any(sql.upper().startswith("DELETE") for sql in executed_sql)

        # Remove one technology and one trailing highlight
        executed_sql.clear()
        event.listen(bind, "before_cursor_execute", capture_sql)
        try:
            response2 = client.patch(
                f"/projects/{project_id}",
                json={
                    "technologies": [
                        {"technology": "Python"},
                        {"technology": "React"},
                        {"technology": "Docker"},
                    ],
                    "highlights": [
                        {"highlight": "First highlight"},
                        {"highlight": "Second highlight updated"},
                    ],
                },
            )
        finally:
            event.remove(bind, "before_cursor_execute", capture_sql)

        assert response2.status_code == 200
        data2 = response2.json()
        assert [t["technology"] for t in data2["technologies"]] == [
            "Python",
            "React",
            "Docker",
        ]
        assert data2["technologies"][0]["id"] == tech_ids_by_name["Python"]
        assert data2["technologies"][1]["id"] == tech_ids_by_name["React"]
        assert [h["id"] for h in data2["highlights"]] == original_highlight_ids[:2]
        assert sum(1 for sql in executed_sql if sql.upper().startswith("DELETE")) == 2
        assert not any(sql.upper().startswith("INSERT") for sql in executed_sql)
        assert not any(sql.upper().startswith("UPDATE") for sql in executed_sql)


class TestSkillAndCategoryUpdates:
    def test_patch_skill_category(self, client):
        created = client.post("/skill-categories", json=skill_category_factory(name="Backend"))
        category_id = created.json()["id"]

        response = client.patch(
            f"/skill-categories/{category_id}",
            json={"name": "Backend Systems", "display_order": 3},
        )
        assert response.status_code == 200
        assert response.json()["name"] == "Backend Systems"
        assert response.json()["display_order"] == 3

    def test_patch_and_delete_skill(self, client):
        cat = client.post("/skill-categories", json=skill_category_factory(name="Languages"))
        category_id = cat.json()["id"]

        created = client.post(
            f"/skill-categories/{category_id}/skills",
            json=skill_factory(name="Python", proficiency=80),
        )
        skill_id = created.json()["id"]

        patched = client.patch(
            f"/skills/{skill_id}",
            json={"name": "Python 3", "proficiency": 95},
        )
        assert patched.status_code == 200
        assert patched.json()["name"] == "Python 3"
        assert patched.json()["proficiency"] == 95

        deleted = client.delete(f"/skills/{skill_id}")
        assert deleted.status_code == 204

        missing = client.delete(f"/skills/{skill_id}")
        assert missing.status_code == 404


class TestCollectionUpdates:
    def test_patch_experience(self, client):
        created = client.post("/experiences", json=experience_factory())
        exp_id = created.json()["id"]

        response = client.patch(
            f"/experiences/{exp_id}",
            json={"position": "Senior Software Engineer", "currently_working": True},
        )
        assert response.status_code == 200
        assert response.json()["position"] == "Senior Software Engineer"
        assert client.patch("/experiences/99999", json={"position": "None"}).status_code == 404

    def test_patch_education(self, client):
        created = client.post("/educations", json=education_factory())
        edu_id = created.json()["id"]

        response = client.patch(
            f"/educations/{edu_id}",
            json={"grade": "9.5 CGPA"},
        )
        assert response.status_code == 200
        assert response.json()["grade"] == "9.5 CGPA"
        assert client.patch("/educations/99999", json={"grade": "A"}).status_code == 404

    def test_patch_certificate(self, client):
        created = client.post("/certificates", json=certificate_factory())
        cert_id = created.json()["id"]

        response = client.patch(
            f"/certificates/{cert_id}",
            json={"featured": True, "issuer": "AWS Training"},
        )
        assert response.status_code == 200
        assert response.json()["featured"] is True
        assert response.json()["issuer"] == "AWS Training"
        assert client.patch("/certificates/99999", json={"issuer": "X"}).status_code == 404

    def test_patch_achievement(self, client):
        created = client.post("/achievements", json=achievement_factory())
        ach_id = created.json()["id"]

        response = client.patch(
            f"/achievements/{ach_id}",
            json={"featured": True, "description": "Updated achievement description"},
        )
        assert response.status_code == 200
        assert response.json()["featured"] is True
        assert response.json()["description"] == "Updated achievement description"
        assert client.patch("/achievements/99999", json={"title": "X"}).status_code == 404

    def test_patch_social_link(self, client):
        created = client.post("/social-links", json=social_link_factory())
        link_id = created.json()["id"]

        response = client.patch(
            f"/social-links/{link_id}",
            json={"username": "aman-dev", "featured": False},
        )
        assert response.status_code == 200
        assert response.json()["username"] == "aman-dev"
        assert response.json()["featured"] is False
        assert client.patch("/social-links/99999", json={"username": "x"}).status_code == 404


class TestContactPatchAndDelete:
    def test_patch_contact_status_and_delete(self, client):
        created = client.post(
            "/contacts",
            json=contact_factory(email="inbox-test@example.com"),
        )
        assert created.status_code == 201
        contact_id = created.json()["id"]
        assert created.json()["status"] == "unread"

        patched = client.patch(
            f"/contacts/{contact_id}",
            json={"status": "read"},
        )
        assert patched.status_code == 200
        assert patched.json()["status"] == "read"

        assert client.patch("/contacts/99999", json={"status": "read"}).status_code == 404

        deleted = client.delete(f"/contacts/{contact_id}")
        assert deleted.status_code == 204


class TestFileUpload:
    def test_upload_list_and_delete_file(self, client):
        png_bytes = BytesIO(
            b"\x89PNG\r\n\x1a\n"
            b"\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde"
            b"\x00\x00\x00\x0cIDATx\x9cc\xf8\xcf\xc0\x00\x00\x03\x01\x01\x00\xc9\xfe\x92\xef"
            b"\x00\x00\x00\x00IEND\xaeB`\x82"
        )
        upload_resp = client.post(
            "/upload?folder=projects",
            files={"file": ("preview.png", png_bytes, "image/png")},
        )
        assert upload_resp.status_code == 201
        data = upload_resp.json()
        assert data["file_url"].startswith("/uploads/projects/")

        list_resp = client.get("/upload?folder=projects")
        assert list_resp.status_code == 200
        assert any(item["file_path"] == data["file_path"] for item in list_resp.json())

        del_resp = client.delete(f"/upload?file_path={data['file_path']}")
        assert del_resp.status_code == 204

    def test_upload_missing_folder_returns_422(self, client):
        png_bytes = BytesIO(b"\x89PNG\r\n\x1a\n")
        resp = client.post(
            "/upload",
            files={"file": ("preview.png", png_bytes, "image/png")},
        )
        assert resp.status_code == 422
