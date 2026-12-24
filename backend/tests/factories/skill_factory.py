"""
Skill test data factory.
"""


def skill_factory(
    **overrides,
):
    """
    Build a Skill payload.
    """

    payload = {
        "name": "Python",
        "icon": "python.svg",
        "proficiency": 95,
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
