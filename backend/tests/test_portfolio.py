"""
Portfolio API Tests.
"""

from app.seed.personal_info_seed import DEFAULT_RESUME_URL
from app.seed.seed import seed_database
from tests.factories.personal_info_factory import personal_info_factory


class TestGetPortfolio:
    """
    Tests for aggregated GET /portfolio endpoint.
    """

    def test_get_portfolio_with_seeded_career_data(
        self,
        client,
        db_session,
    ):
        seed_database(db_session)

        response = client.get("/portfolio")

        assert response.status_code == 200
        data = response.json()

        # Backward-compatible existing keys
        assert data["personal_info"] is not None
        assert data["personal_info"]["resume_url"] == DEFAULT_RESUME_URL
        assert isinstance(data["projects"], list)
        assert isinstance(data["skills"], list)
        assert isinstance(data["achievements"], list)

        # Aggregated career collections
        assert isinstance(data["experiences"], list)
        assert isinstance(data["educations"], list)
        assert isinstance(data["certificates"], list)
        assert len(data["experiences"]) >= 1
        assert len(data["educations"]) >= 1
        assert len(data["certificates"]) >= 2

        # Verify seeded resume PDF is served statically
        pdf_response = client.get(data["personal_info"]["resume_url"])
        assert pdf_response.status_code == 200
        assert pdf_response.headers["content-type"].startswith("application/pdf")
        assert pdf_response.content.startswith(b"%PDF-")

    def test_get_portfolio_orders_career_records_by_display_order(
        self,
        client,
    ):
        # Create personal info with relative /uploads/resumes/ PDF path
        profile_res = client.post(
            "/personal-info",
            json=personal_info_factory(
                resume_url="/uploads/resumes/custom_resume.pdf",
            ),
        )
        assert profile_res.status_code == 201

        # Create experiences out of display_order
        exp_second = client.post(
            "/experiences",
            json={
                "company_name": "Beta Systems",
                "position": "Backend Intern",
                "employment_type": "Internship",
                "location": "Remote",
                "start_date": "2024-01-01",
                "end_date": "2024-06-01",
                "currently_working": False,
                "description": "Built internal APIs.",
                "display_order": 2,
            },
        )
        exp_first = client.post(
            "/experiences",
            json={
                "company_name": "Alpha Labs",
                "position": "Backend Engineer",
                "employment_type": "Full-time",
                "location": "Remote",
                "start_date": "2025-01-01",
                "end_date": None,
                "currently_working": True,
                "description": "Leading backend services.",
                "display_order": 1,
            },
        )
        assert exp_second.status_code == 201
        assert exp_first.status_code == 201

        # Create educations out of display_order
        edu_second = client.post(
            "/educations",
            json={
                "institution_name": "High School",
                "degree": "Senior Secondary",
                "field_of_study": "Science",
                "location": "India",
                "start_date": "2020-04-01",
                "end_date": "2022-03-01",
                "currently_studying": False,
                "display_order": 2,
            },
        )
        edu_first = client.post(
            "/educations",
            json={
                "institution_name": "Tech University",
                "degree": "Bachelor of Technology",
                "field_of_study": "CSE",
                "location": "India",
                "start_date": "2022-08-01",
                "end_date": None,
                "currently_studying": True,
                "display_order": 1,
            },
        )
        assert edu_second.status_code == 201
        assert edu_first.status_code == 201

        # Create certificates out of display_order
        cert_second = client.post(
            "/certificates",
            json={
                "title": "Docker Mastery",
                "issuer": "Coursera",
                "issue_date": "2025-02-01",
                "display_order": 2,
            },
        )
        cert_first = client.post(
            "/certificates",
            json={
                "title": "FastAPI Architecture",
                "issuer": "Udemy",
                "issue_date": "2025-01-01",
                "credential_url": "https://udemy.com/certificate/123",
                "display_order": 1,
            },
        )
        assert cert_second.status_code == 201
        assert cert_first.status_code == 201

        response = client.get("/portfolio")
        assert response.status_code == 200
        data = response.json()

        assert data["personal_info"]["resume_url"] == "/uploads/resumes/custom_resume.pdf"
        assert [e["company_name"] for e in data["experiences"]] == [
            "Alpha Labs",
            "Beta Systems",
        ]
        assert [e["institution_name"] for e in data["educations"]] == [
            "Tech University",
            "High School",
        ]
        assert [c["title"] for c in data["certificates"]] == [
            "FastAPI Architecture",
            "Docker Mastery",
        ]

    def test_get_portfolio_excludes_draft_archived_and_unpublished_projects(
        self,
        client,
    ):
        from tests.factories.project_factory import project_factory

        profile_res = client.post(
            "/personal-info",
            json=personal_info_factory(),
        )
        assert profile_res.status_code == 201

        for payload in (
            project_factory(
                title="Live Deployed App",
                code_name="LIVE_APP",
                status="DEPLOYED",
                is_published=True,
                display_order=1,
            ),
            project_factory(
                title="Unpublished App",
                code_name="UNPUBLISHED_APP",
                status="DEPLOYED",
                is_published=False,
                display_order=2,
            ),
            project_factory(
                title="Draft Case Study",
                code_name="DRAFT_STUDY",
                status="DRAFT",
                is_published=True,
                display_order=3,
            ),
            project_factory(
                title="Archived CLI",
                code_name="ARCHIVED_CLI",
                status="ARCHIVED",
                is_published=True,
                display_order=4,
            ),
            project_factory(
                title="Active Published App",
                code_name="ACTIVE_APP",
                status="ACTIVE",
                is_published=True,
                display_order=5,
            ),
        ):
            res = client.post("/projects", json=payload)
            assert res.status_code == 201

        portfolio_res = client.get("/portfolio")
        assert portfolio_res.status_code == 200
        visible_codes = [p["code_name"] for p in portfolio_res.json()["projects"]]
        assert visible_codes == ["LIVE_APP", "ACTIVE_APP"]

        # Admin endpoint still returns all 5 projects
        admin_res = client.get("/projects")
        assert admin_res.status_code == 200
        assert len(admin_res.json()) == 5
