"""
SEO & Social Preview API

Serves robots.txt, dynamic sitemap.xml, and server-rendered OpenGraph / Twitter
Card metadata pages for shared project links.
"""

from html import escape as html_escape
import json
from urllib.parse import quote
from xml.sax.saxutils import escape as xml_escape

from fastapi import APIRouter, Depends, Request, Response, status
from fastapi.responses import HTMLResponse, PlainTextResponse

from app.core.config import get_public_site_url
from app.core.dependencies import get_project_service
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.services.project_service import ProjectService

router = APIRouter(tags=["SEO"])

SITE_NAME = "Aman Kumar"
DEFAULT_SITE_TITLE = "Aman Kumar | Software Engineer"
DEFAULT_SITE_DESCRIPTION = (
    "Computer Science undergraduate and Full-Stack Developer building "
    "high-performance web applications, scalable backend systems, and "
    "algorithmic solutions."
)
DEFAULT_OG_IMAGE_PATH = "/og-image.png"


def _escape_xml(value: str) -> str:
    """
    Escape text for safe inclusion inside XML elements and attributes.
    """

    return xml_escape(value, {'"': "&quot;", "'": "&apos;"})


def _normalize_description(
    description: str | None,
    fallback: str = DEFAULT_SITE_DESCRIPTION,
) -> str:
    """
    Collapse whitespace/newlines and fall back to the default summary if blank.
    """

    if not description:
        return fallback

    cleaned = " ".join(description.split())
    return cleaned or fallback


def _resolve_share_image_url(
    image_url: str | None,
    public_site_url: str,
    backend_base_url: str,
) -> str:
    """
    Resolve a project image URL to a safe absolute URL or fall back to the
    default portfolio social preview image.
    """

    fallback = f"{public_site_url}{DEFAULT_OG_IMAGE_PATH}"
    if not image_url:
        return fallback

    trimmed = image_url.strip()
    if not trimmed:
        return fallback

    lower = trimmed.lower()
    if lower.startswith(("http://", "https://")):
        return trimmed

    if trimmed.startswith("/uploads/"):
        return f"{backend_base_url}{trimmed}"

    if trimmed.startswith("/") and not trimmed.startswith("//"):
        return f"{public_site_url}{trimmed}"

    return fallback


def _safe_json_for_script(value: str) -> str:
    """
    Serialize a string as a JS literal safe to embed inside a <script> tag.
    """

    return (
        json.dumps(value)
        .replace("<", "\\u003c")
        .replace(">", "\\u003e")
        .replace("&", "\\u0026")
    )


def _render_share_html(
    *,
    title: str,
    description: str,
    canonical_url: str,
    image_url: str,
    og_type: str = "article",
    redirect_url: str | None = None,
    robots: str | None = None,
    heading: str | None = None,
    cta_label: str = "Open project case study",
    cta_url: str | None = None,
) -> str:
    """
    Render an HTML document with escaped OpenGraph, Twitter Card, and canonical tags.
    """

    escaped_title = html_escape(title, quote=True)
    escaped_description = html_escape(description, quote=True)
    escaped_canonical = html_escape(canonical_url, quote=True)
    escaped_image = html_escape(image_url, quote=True)
    escaped_og_type = html_escape(og_type, quote=True)
    escaped_site_name = html_escape(SITE_NAME, quote=True)
    escaped_heading = html_escape(heading or title, quote=True)
    escaped_cta_label = html_escape(cta_label, quote=True)
    escaped_cta_url = html_escape(cta_url or canonical_url, quote=True)

    robots_tag = (
        f'    <meta name="robots" content="{html_escape(robots, quote=True)}" />\n'
        if robots
        else ""
    )

    redirect_tags = ""
    if redirect_url:
        escaped_redirect = html_escape(redirect_url, quote=True)
        safe_redirect_js = _safe_json_for_script(redirect_url)
        redirect_tags = (
            f'    <meta http-equiv="refresh" content="0;url={escaped_redirect}" />\n'
            f"    <script>window.location.replace({safe_redirect_js});</script>\n"
        )

    return (
        "<!doctype html>\n"
        '<html lang="en">\n'
        "  <head>\n"
        '    <meta charset="UTF-8" />\n'
        '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n'
        f"    <title>{escaped_title}</title>\n"
        f'    <meta name="description" content="{escaped_description}" />\n'
        f"{robots_tag}"
        f'    <link rel="canonical" href="{escaped_canonical}" />\n'
        f'    <meta property="og:type" content="{escaped_og_type}" />\n'
        f'    <meta property="og:site_name" content="{escaped_site_name}" />\n'
        f'    <meta property="og:title" content="{escaped_title}" />\n'
        f'    <meta property="og:description" content="{escaped_description}" />\n'
        f'    <meta property="og:url" content="{escaped_canonical}" />\n'
        f'    <meta property="og:image" content="{escaped_image}" />\n'
        '    <meta name="twitter:card" content="summary_large_image" />\n'
        f'    <meta name="twitter:title" content="{escaped_title}" />\n'
        f'    <meta name="twitter:description" content="{escaped_description}" />\n'
        f'    <meta name="twitter:image" content="{escaped_image}" />\n'
        f"{redirect_tags}"
        "  </head>\n"
        "  <body>\n"
        "    <main>\n"
        f"      <h1>{escaped_heading}</h1>\n"
        f"      <p>{escaped_description}</p>\n"
        f'      <p><a href="{escaped_cta_url}">{escaped_cta_label}</a></p>\n'
        "    </main>\n"
        "  </body>\n"
        "</html>\n"
    )


@router.get(
    "/robots.txt",
    response_class=PlainTextResponse,
    include_in_schema=False,
)
def get_robots_txt() -> PlainTextResponse:
    """
    Return crawler directives excluding admin/login routes and referencing sitemap.xml.
    """

    site_url = get_public_site_url()
    content = (
        "User-agent: *\n"
        "Allow: /\n"
        "Disallow: /admin\n"
        "Disallow: /admin/\n"
        "Disallow: /login\n"
        "\n"
        f"Sitemap: {site_url}/sitemap.xml\n"
    )
    return PlainTextResponse(content=content, media_type="text/plain; charset=utf-8")


@router.get(
    "/sitemap.xml",
    include_in_schema=False,
)
def get_sitemap_xml(
    service: ProjectService = Depends(get_project_service),
) -> Response:
    """
    Generate a dynamic XML sitemap containing the homepage and all live projects.
    """

    site_url = get_public_site_url()
    projects = service.find_all()

    urls = [
        (f"{site_url}/", "weekly", "1.0"),
    ]
    for project in projects:
        urls.append(
            (f"{site_url}/projects/{project.id}", "monthly", "0.8"),
        )

    entries = "\n".join(
        "  <url>\n"
        f"    <loc>{_escape_xml(loc)}</loc>\n"
        f"    <changefreq>{changefreq}</changefreq>\n"
        f"    <priority>{priority}</priority>\n"
        "  </url>"
        for loc, changefreq, priority in urls
    )

    xml_content = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{entries}\n"
        "</urlset>\n"
    )
    return Response(
        content=xml_content,
        media_type="application/xml; charset=utf-8",
    )


@router.get(
    "/share/projects/{project_id}",
    response_class=HTMLResponse,
    include_in_schema=False,
)
def get_project_share_page(
    project_id: str,
    request: Request,
    service: ProjectService = Depends(get_project_service),
) -> HTMLResponse:
    """
    Serve crawler-friendly OpenGraph and Twitter Card metadata for a project
    and redirect human visitors to the corresponding SPA route.
    """

    public_site_url = get_public_site_url()
    backend_base_url = str(request.base_url).rstrip("/")
    default_image_url = f"{public_site_url}{DEFAULT_OG_IMAGE_PATH}"

    project = None
    if project_id.isdigit() and int(project_id) > 0:
        try:
            project = service.find_by_id(int(project_id))
        except ResourceNotFoundException:
            project = None

    if project is None:
        safe_segment = quote(project_id, safe="")
        not_found_html = _render_share_html(
            title=f"Project Not Found | {SITE_NAME}",
            description=(
                "The requested project case study could not be found on "
                f"{SITE_NAME}'s portfolio."
            ),
            canonical_url=f"{public_site_url}/projects/{safe_segment}",
            image_url=default_image_url,
            og_type="website",
            robots="noindex, nofollow",
            heading="Project Not Found",
            cta_label="Return to portfolio",
            cta_url=f"{public_site_url}/",
        )
        return HTMLResponse(
            content=not_found_html,
            status_code=status.HTTP_404_NOT_FOUND,
        )

    canonical_url = f"{public_site_url}/projects/{project.id}"
    description = _normalize_description(project.description)
    image_url = _resolve_share_image_url(
        project.image_url,
        public_site_url=public_site_url,
        backend_base_url=backend_base_url,
    )

    html_content = _render_share_html(
        title=f"{project.title} | {SITE_NAME}",
        description=description,
        canonical_url=canonical_url,
        image_url=image_url,
        og_type="article",
        redirect_url=canonical_url,
        heading=project.title,
        cta_label="View project case study",
        cta_url=canonical_url,
    )
    return HTMLResponse(
        content=html_content,
        status_code=status.HTTP_200_OK,
    )
