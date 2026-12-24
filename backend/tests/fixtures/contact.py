"""
Contact fixtures.
"""

import pytest


@pytest.fixture
def contact_payload():
    """
    Valid contact payload.
    """

    return {
        "name": "Aman Kumar",
        "email": "aman@example.com",
        "subject": "Portfolio Test",
        "message": "Hello from pytest.",
    }


@pytest.fixture
def duplicate_contact_payload():
    """
    Duplicate contact payload.
    """

    return {
        "name": "Duplicate User",
        "email": "duplicate@example.com",
        "subject": "Testing Contact",
        "message": "Duplicate message.",
    }
