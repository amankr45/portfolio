"""
Project test data factory.
"""


def project_factory(
    **overrides,
):
    """
    Build a Project payload.
    """

    payload = {
        "title": "Portfolio Backend",
        "code_name": "portfolio-backend",
        "description": "Backend built with FastAPI.",
        "github_url": "https://github.com/amankr45/portfolio-backend",
        "live_url": "https://portfolio.example.com",
        "image_url": "https://example.com/project.png",
        "status": "Completed",
        "featured": True,
        "display_order": 1,
        "technologies": [
            {
                "technology": "FastAPI",
            },
            {
                "technology": "PostgreSQL",
            },
        ],
        "highlights": [
            {
                "highlight": "Repository Pattern",
            },
            {
                "highlight": "Docker Support",
            },
        ],
    }

    payload.update(overrides)

    return payload
