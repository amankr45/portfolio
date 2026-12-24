"""
Achievement test data factory.
"""


def achievement_factory(
    **overrides,
):
    """
    Build an Achievement payload.
    """

    payload = {
        "title": "Winner - Smart India Hackathon",
        "description": (
            "Won the Smart India Hackathon for developing "
            "an AI-powered education platform."
        ),
        "issuer": "Government of India",
        "achievement_date": "2024-12-15",
        "image_url": "https://example.com/achievement.png",
        "featured": True,
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
