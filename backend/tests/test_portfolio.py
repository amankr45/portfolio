"""
Portfolio API Tests.
"""

from contextlib import contextmanager
import re

from sqlalchemy import event

from app.core.portfolio_cache import (
    PORTFOLIO_CACHE_CONTROL,
    PortfolioCache,
    if_none_match_matches,
)
from app.seed.personal_info_seed import DEFAULT_RESUME_URL
from app.seed.seed import seed_database
from tests.factories.personal_info_factory import personal_info_factory


STRONG_SHA256_ETAG_RE = re.compile(r'^"[0-9a-f]{64}"$')


@contextmanager
def count_sql_queries(db_session):
    """
    Count SQL statements executed on ``db_session``'s bind within the block.
    """

    statements: list[str] = []
    bind = db_session.get_bind()

    def _before_cursor_execute(
        conn,
        cursor,
        statement,
        parameters,
        context,
        executemany,
    ):
        statements.append(statement)

    event.listen(bind, "before_cursor_execute", _before_cursor_execute)
    try:
        yield statements
    finally:
        event.remove(bind, "before_cursor_execute", _before_cursor_execute)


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


class TestPortfolioCompressionAndCaching:
    """
    Regression tests for GZip compression, ETag/304 revalidation,
    CORS header exposure, and SQL query elimination on GET /portfolio.
    """

    def test_seeded_portfolio_gzip_headers_cors_and_wire_size(
        self,
        unauthenticated_client,
        db_session,
    ):
        seed_database(db_session)

        response = unauthenticated_client.get(
            "/portfolio",
            headers={
                "Accept-Encoding": "gzip",
                "Origin": "http://localhost:5173",
            },
        )

        assert response.status_code == 200
        assert response.headers.get("content-encoding") == "gzip"
        assert "accept-encoding" in response.headers.get("vary", "").lower()
        assert response.headers.get("cache-control") == PORTFOLIO_CACHE_CONTROL
        etag = response.headers.get("etag")
        assert etag is not None
        assert STRONG_SHA256_ETAG_RE.match(etag)

        # CORS headers must apply to compressed responses and expose ETag
        assert (
            response.headers.get("access-control-allow-origin")
            == "http://localhost:5173"
        )
        exposed = [
            h.strip().lower()
            for h in response.headers.get(
                "access-control-expose-headers", ""
            ).split(",")
        ]
        assert "etag" in exposed

        # Verify significant wire compression on seeded payload (~1,691 vs ~5,229 bytes)
        raw_bytes = len(response.content)
        compressed_bytes = int(response.headers["content-length"])
        assert raw_bytes > 4000
        assert compressed_bytes < raw_bytes * 0.45

        # Identity encoding returns identical payload and ETag
        plain_response = unauthenticated_client.get(
            "/portfolio",
            headers={"Accept-Encoding": "identity"},
        )
        assert plain_response.status_code == 200
        assert "content-encoding" not in plain_response.headers
        assert plain_response.headers.get("etag") == etag
        assert plain_response.headers.get("cache-control") == PORTFOLIO_CACHE_CONTROL
        assert plain_response.content == response.content

    def test_warm_cache_hit_and_304_execute_zero_sql_queries(
        self,
        unauthenticated_client,
        db_session,
    ):
        seed_database(db_session)

        # Cold miss executes the 10 aggregation SQL queries
        with count_sql_queries(db_session) as cold_queries:
            cold_response = unauthenticated_client.get("/portfolio")
        assert cold_response.status_code == 200
        assert len(cold_queries) == 10
        etag = cold_response.headers["etag"]

        # Warm hit without If-None-Match executes 0 SQL queries
        with count_sql_queries(db_session) as warm_queries:
            warm_response = unauthenticated_client.get("/portfolio")
        assert warm_response.status_code == 200
        assert len(warm_queries) == 0
        assert warm_response.headers["etag"] == etag
        assert warm_response.headers["cache-control"] == PORTFOLIO_CACHE_CONTROL
        assert warm_response.json() == cold_response.json()

        # Conditional If-None-Match variants return 304 with 0 body bytes & 0 SQL queries
        weak_etag = f"W/{etag}"
        matching_headers = [
            etag,
            weak_etag,
            f'"other-etag", {etag}, "another"',
            f'"other-etag", {weak_etag}',
            "*",
        ]
        for header_value in matching_headers:
            with count_sql_queries(db_session) as reval_queries:
                reval_response = unauthenticated_client.get(
                    "/portfolio",
                    headers={
                        "If-None-Match": header_value,
                        "Origin": "http://localhost:5173",
                    },
                )
            assert reval_response.status_code == 304
            assert reval_response.content == b""
            assert reval_response.headers["etag"] == etag
            assert (
                reval_response.headers["cache-control"]
                == PORTFOLIO_CACHE_CONTROL
            )
            assert (
                reval_response.headers.get("access-control-allow-origin")
                == "http://localhost:5173"
            )
            assert "etag" in reval_response.headers.get(
                "access-control-expose-headers", ""
            ).lower()
            assert len(reval_queries) == 0

        # Non-matching If-None-Match returns 200 from warm cache with 0 SQL queries
        with count_sql_queries(db_session) as mismatch_queries:
            mismatch_response = unauthenticated_client.get(
                "/portfolio",
                headers={"If-None-Match": '"non-matching-etag"'},
            )
        assert mismatch_response.status_code == 200
        assert mismatch_response.headers["etag"] == etag
        assert mismatch_response.json() == cold_response.json()
        assert len(mismatch_queries) == 0


class TestPortfolioCacheInvalidation:
    """
    Verify admin create, update, and delete operations across all eight
    portfolio write domains invalidate the in-process cache immediately.
    """

    def test_personal_info_create_and_update_invalidate_cache(
        self,
        client,
    ):
        # Create personal info -> first GET warms cache
        create_res = client.post(
            "/personal-info",
            json=personal_info_factory(tagline="Initial Tagline"),
        )
        assert create_res.status_code == 201

        first = client.get("/portfolio")
        assert first.status_code == 200
        assert first.json()["personal_info"]["tagline"] == "Initial Tagline"
        etag_1 = first.headers["etag"]

        # Update personal info -> cache invalidated
        update_res = client.put(
            "/personal-info",
            json={"tagline": "Updated Tagline"},
        )
        assert update_res.status_code == 200

        second = client.get(
            "/portfolio",
            headers={"If-None-Match": etag_1},
        )
        assert second.status_code == 200
        assert second.json()["personal_info"]["tagline"] == "Updated Tagline"
        assert second.headers["etag"] != etag_1

    def test_all_collection_domains_invalidate_on_create_update_delete(
        self,
        client,
        db_session,
    ):
        seed_database(db_session)

        def fetch_fresh(prev_etag: str) -> tuple[dict, str]:
            res = client.get(
                "/portfolio",
                headers={"If-None-Match": prev_etag},
            )
            assert res.status_code == 200
            new_etag = res.headers["etag"]
            assert new_etag != prev_etag
            return res.json(), new_etag

        initial = client.get("/portfolio")
        assert initial.status_code == 200
        current_etag = initial.headers["etag"]

        # 1. Projects: create, update, delete
        proj_create = client.post(
            "/projects",
            json={
                "title": "Cache Test Project",
                "code_name": "cache-test-project",
                "description": "Tests cache invalidation.",
                "github_url": "https://github.com/example/cache-test",
                "status": "COMPLETED",
                "featured": False,
                "display_order": 99,
                "technologies": [{"technology": "FastAPI"}],
                "highlights": [{"highlight": "Zero stale reads"}],
            },
        )
        assert proj_create.status_code == 201
        project_id = proj_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(p["id"] == project_id for p in data["projects"])

        proj_update = client.patch(
            f"/projects/{project_id}",
            json={"title": "Cache Test Project Updated"},
        )
        assert proj_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            p["id"] == project_id and p["title"] == "Cache Test Project Updated"
            for p in data["projects"]
        )

        proj_delete = client.delete(f"/projects/{project_id}")
        assert proj_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(p["id"] != project_id for p in data["projects"])

        # 2. Skill categories + 3. Skills: create, update, delete
        cat_create = client.post(
            "/skill-categories",
            json={"name": "Cache Testing Tools", "display_order": 99},
        )
        assert cat_create.status_code == 201
        category_id = cat_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(c["id"] == category_id for c in data["skills"])

        cat_update = client.patch(
            f"/skill-categories/{category_id}",
            json={"name": "Cache Testing Tools Updated"},
        )
        assert cat_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            c["id"] == category_id
            and c["name"] == "Cache Testing Tools Updated"
            for c in data["skills"]
        )

        skill_create = client.post(
            f"/skill-categories/{category_id}/skills",
            json={
                "name": "HTTP Caching",
                "icon": "cache",
                "proficiency": 95,
                "display_order": 1,
            },
        )
        assert skill_create.status_code == 201
        skill_id = skill_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        cat_entry = next(c for c in data["skills"] if c["id"] == category_id)
        assert any(s["id"] == skill_id for s in cat_entry["skills"])

        skill_update = client.patch(
            f"/skills/{skill_id}",
            json={"name": "HTTP Caching RFC 9110"},
        )
        assert skill_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        cat_entry = next(c for c in data["skills"] if c["id"] == category_id)
        assert any(
            s["id"] == skill_id and s["name"] == "HTTP Caching RFC 9110"
            for s in cat_entry["skills"]
        )

        skill_delete = client.delete(f"/skills/{skill_id}")
        assert skill_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        cat_entry = next(c for c in data["skills"] if c["id"] == category_id)
        assert all(s["id"] != skill_id for s in cat_entry["skills"])

        cat_delete = client.delete(f"/skill-categories/{category_id}")
        assert cat_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(c["id"] != category_id for c in data["skills"])

        # 4. Achievements: create, update, delete
        ach_create = client.post(
            "/achievements",
            json={
                "title": "Cache Invalidation Award",
                "description": "Awarded for fresh data.",
                "issuer": "Engineering",
                "achievement_date": "2026-01-15",
                "featured": False,
                "display_order": 99,
            },
        )
        assert ach_create.status_code == 201
        ach_id = ach_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(a["id"] == ach_id for a in data["achievements"])

        ach_update = client.patch(
            f"/achievements/{ach_id}",
            json={"title": "Cache Invalidation Award Updated"},
        )
        assert ach_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            a["id"] == ach_id
            and a["title"] == "Cache Invalidation Award Updated"
            for a in data["achievements"]
        )

        ach_delete = client.delete(f"/achievements/{ach_id}")
        assert ach_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(a["id"] != ach_id for a in data["achievements"])

        # 5. Experiences: create, update, delete
        exp_create = client.post(
            "/experiences",
            json={
                "company_name": "CacheCorp",
                "position": "Performance Engineer",
                "employment_type": "Full-time",
                "location": "Remote",
                "start_date": "2025-01-01",
                "end_date": None,
                "currently_working": True,
                "description": "Optimized APIs.",
                "display_order": 99,
            },
        )
        assert exp_create.status_code == 201
        exp_id = exp_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(e["id"] == exp_id for e in data["experiences"])

        exp_update = client.patch(
            f"/experiences/{exp_id}",
            json={"position": "Staff Performance Engineer"},
        )
        assert exp_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            e["id"] == exp_id and e["position"] == "Staff Performance Engineer"
            for e in data["experiences"]
        )

        exp_delete = client.delete(f"/experiences/{exp_id}")
        assert exp_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(e["id"] != exp_id for e in data["experiences"])

        # 6. Educations: create, update, delete
        edu_create = client.post(
            "/educations",
            json={
                "institution_name": "Cache Institute",
                "degree": "M.Tech",
                "field_of_study": "Distributed Systems",
                "location": "Remote",
                "start_date": "2024-01-01",
                "end_date": "2025-12-01",
                "currently_studying": False,
                "display_order": 99,
            },
        )
        assert edu_create.status_code == 201
        edu_id = edu_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(e["id"] == edu_id for e in data["educations"])

        edu_update = client.patch(
            f"/educations/{edu_id}",
            json={"degree": "M.S."},
        )
        assert edu_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            e["id"] == edu_id and e["degree"] == "M.S."
            for e in data["educations"]
        )

        edu_delete = client.delete(f"/educations/{edu_id}")
        assert edu_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(e["id"] != edu_id for e in data["educations"])

        # 7. Certificates: create, update, delete
        cert_create = client.post(
            "/certificates",
            json={
                "title": "HTTP Caching Mastery",
                "issuer": "IETF",
                "issue_date": "2026-02-01",
                "display_order": 99,
            },
        )
        assert cert_create.status_code == 201
        cert_id = cert_create.json()["id"]
        data, current_etag = fetch_fresh(current_etag)
        assert any(c["id"] == cert_id for c in data["certificates"])

        cert_update = client.patch(
            f"/certificates/{cert_id}",
            json={"title": "HTTP Caching Mastery RFC 9110"},
        )
        assert cert_update.status_code == 200
        data, current_etag = fetch_fresh(current_etag)
        assert any(
            c["id"] == cert_id
            and c["title"] == "HTTP Caching Mastery RFC 9110"
            for c in data["certificates"]
        )

        cert_delete = client.delete(f"/certificates/{cert_id}")
        assert cert_delete.status_code == 204
        data, current_etag = fetch_fresh(current_etag)
        assert all(c["id"] != cert_id for c in data["certificates"])


class TestPortfolioCacheUnit:
    """
    Unit tests for PortfolioCache versioning and RFC 9110 If-None-Match parsing.
    """

    def test_stale_write_does_not_overwrite_invalidated_cache(self):
        cache = PortfolioCache()
        entry, version = cache.get_snapshot()
        assert entry is None

        # Concurrent admin mutation invalidates cache before DB read finishes
        cache.invalidate()

        returned = cache.set(b'{"stale":true}', expected_version=version)
        assert returned.body == b'{"stale":true}'
        assert cache.get() is None

        # Subsequent fresh read with updated version populates cache
        _, fresh_version = cache.get_snapshot()
        fresh = cache.set(b'{"fresh":true}', expected_version=fresh_version)
        assert cache.get() == fresh

    def test_if_none_match_rfc9110_parsing(self):
        etag = '"abc123"'
        assert if_none_match_matches("*", etag) is True
        assert if_none_match_matches('  *  ', etag) is True
        assert if_none_match_matches('"abc123"', etag) is True
        assert if_none_match_matches('W/"abc123"', etag) is True
        assert if_none_match_matches('"a,b", W/"abc123", "xyz"', etag) is True
        assert if_none_match_matches(['"other"', 'W/"abc123"'], etag) is True
        assert if_none_match_matches('w/"abc123"', etag) is False
        assert if_none_match_matches('"different"', etag) is False
        assert if_none_match_matches("", etag) is False
        assert if_none_match_matches(None, etag) is False

