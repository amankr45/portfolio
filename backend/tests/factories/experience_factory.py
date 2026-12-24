"""
Experience test data factory.
"""


def experience_factory(
    **overrides,
):
    """
    Build an Experience payload.
    """

    payload = {
        "company_name": "OpenAI",
        "position": "Backend Developer",
        "employment_type": "Full-time",
        "location": "Remote",
        "start_date": "2024-01-01",
        "end_date": None,
        "currently_working": True,
        "description": "Building backend systems.",
        "company_logo": "https://example.com/logo.png",
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
