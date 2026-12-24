"""
Contact test data factory.
"""


def contact_factory(
    **overrides,
):
    """
    Build a contact payload.

    Any provided keyword arguments override
    the default values.
    """

    payload = {
        "name": "Aman Kumar",
        "email": "aman@example.com",
        "subject": "Portfolio Test",
        "message": "Hello from pytest.",
    }

    payload.update(
        overrides,
    )

    return payload
