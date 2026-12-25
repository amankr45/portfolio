"""
SEO & Social Preview Endpoint Tests.
"""

import xml.etree.ElementTree as ET

from tests.factories.project_factory import project_factory


SITEMAP_NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}


class TestRobotsTxt:
    """
    Tests for GET /robots.txt.
    """

    def test_robots_txt_returns_directives_and_sitemap(
        self,
        unauthenticated_client,
        monkeypatch,
    ):
        monkeypatch.setenv("PUBLIC_SITE_URL", "https://amankumar.dev/")

        response = unauthenticated_client.get("/robots.txt")

        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/plain")
        body = response.text
        assert "User-agent: *" in body
        assert "Allow: /" in body
        assert "Disallow: /admin" in body
        assert "Disallow: /login" in body
        assert "Sitemap: https://amankumar.dev/sitemap.xml" in body


class TestSitemapXml:
    """
    Tests for GET /sitemap.xml.
    """

    def test_sitemap_xml_lists_homepage_and_projects_excluding_admin_routes(
        self,
        client,
        unauthenticated_client,
        monkeypatch,
    ):
        monkeypatch.setenv("PUBLIC_SITE_URL", "https://amankumar.dev")

        first = client.post(
            "/projects",
            json=project_factory(
                title="Portfolio Engine",
                code_name="seo-sitemap-one",
                display_order=1,
            ),
        )
        second = client.post(
            "/projects",
            json=project_factory(
                title="Distributed Cache",
                code_name="seo-sitemap-two",
                display_order=2,
            ),
        )
        assert first.status_code == 201
        assert second.status_code == 201
        first_id = first.json()["id"]
        second_id = second.json()["id"]

        response = unauthenticated_client.get("/sitemap.xml")

        assert response.status_code == 200
        assert response.headers["content-type"].startswith("application/xml")

        root = ET.fromstring(response.text)
        locs = [el.text for el in root.findall("sm:url/sm:loc", SITEMAP_NS)]

        assert "https://amankumar.dev/" in locs
        assert f"https://amankumar.dev/projects/{first_id}" in locs
        assert f"https://amankumar.dev/projects/{second_id}" in locs
        assert all("/admin" not in loc and "/login" not in loc for loc in locs)


class TestProjectSharePreview:
    """
    Tests for GET /share/projects/{project_id}.
    """

    def test_share_project_renders_escaped_meta_tags_and_redirect(
        self,
        client,
        unauthenticated_client,
        monkeypatch,
    ):
        monkeypatch.setenv("PUBLIC_SITE_URL", "https://amankumar.dev")

        payload = project_factory(
            title='Cloud <script>alert("xss")</script> & Analytics',
            code_name="seo-xss-project",
            description='Built a "fast" system with <img src=x onerror=alert(1)> & zero downtime.',
            image_url="https://cdn.example.com/covers/cloud.png",
        )
        created = client.post("/projects", json=payload)
        assert created.status_code == 201
        project_id = created.json()["id"]

        response = unauthenticated_client.get(f"/share/projects/{project_id}")

        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/html")
        html = response.text

        # Raw script/event-handler markup must be escaped
        assert "<script>alert" not in html
        assert "<img src=x" not in html
        assert (
            "Cloud &lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; Analytics | Aman Kumar"
            in html
        )
        assert (
            'Built a &quot;fast&quot; system with &lt;img src=x onerror=alert(1)&gt; &amp; zero downtime.'
            in html
        )
        assert (
            f'<link rel="canonical" href="https://amankumar.dev/projects/{project_id}" />'
            in html
        )
        assert (
            f'<meta property="og:url" content="https://amankumar.dev/projects/{project_id}" />'
            in html
        )
        assert (
            '<meta property="og:image" content="https://cdn.example.com/covers/cloud.png" />'
            in html
        )
        assert (
            '<meta name="twitter:card" content="summary_large_image" />'
            in html
        )
        assert (
            '<meta name="twitter:image" content="https://cdn.example.com/covers/cloud.png" />'
            in html
        )
        assert (
            f'<meta http-equiv="refresh" content="0;url=https://amankumar.dev/projects/{project_id}" />'
            in html
        )

    def test_share_project_falls_back_to_default_og_image_when_missing(
        self,
        client,
        unauthenticated_client,
        monkeypatch,
    ):
        monkeypatch.setenv("PUBLIC_SITE_URL", "https://amankumar.dev")

        payload = project_factory(
            title="Minimal Project",
            code_name="seo-no-image",
            image_url=None,
        )
        created = client.post("/projects", json=payload)
        assert created.status_code == 201
        project_id = created.json()["id"]

        response = unauthenticated_client.get(f"/share/projects/{project_id}")

        assert response.status_code == 200
        assert (
            '<meta property="og:image" content="https://amankumar.dev/og-image.png" />'
            in response.text
        )
        assert (
            '<meta name="twitter:image" content="https://amankumar.dev/og-image.png" />'
            in response.text
        )

    def test_share_project_returns_404_metadata_for_missing_or_invalid_id(
        self,
        unauthenticated_client,
        monkeypatch,
    ):
        monkeypatch.setenv("PUBLIC_SITE_URL", "https://amankumar.dev")

        missing_response = unauthenticated_client.get("/share/projects/999999")
        assert missing_response.status_code == 404
        assert missing_response.headers["content-type"].startswith("text/html")
        assert "<title>Project Not Found | Aman Kumar</title>" in missing_response.text
        assert '<meta name="robots" content="noindex, nofollow" />' in missing_response.text
        assert (
            '<meta property="og:image" content="https://amankumar.dev/og-image.png" />'
            in missing_response.text
        )

        invalid_response = unauthenticated_client.get("/share/projects/not-a-number")
        assert invalid_response.status_code == 404
        assert "<title>Project Not Found | Aman Kumar</title>" in invalid_response.text
