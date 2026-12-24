"""
Skill Category test data factory.
"""


def skill_category_factory(
    **overrides,
):
    """
    Build a Skill Category payload.
    """

    payload = {
        "name": "Backend",
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
