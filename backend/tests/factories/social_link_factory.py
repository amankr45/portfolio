"""
Social Link test data factory.
"""


def social_link_factory(
    **overrides,
):
    """
    Build a Social Link payload.
    """

    payload = {
        "platform": "GitHub",
        "url": "https://github.com/amankr45",
        "icon": "github",
        "username": "amankr45",
        "featured": True,
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
