"""
Education test data factory.
"""


def education_factory(
    **overrides,
):
    """
    Build an Education payload.
    """

    payload = {
        "institution_name": "ABC University",
        "degree": "Bachelor of Technology",
        "field_of_study": "Computer Science",
        "location": "India",
        "start_date": "2021-08-01",
        "end_date": "2025-05-30",
        "currently_studying": False,
        "grade": "8.2 CGPA",
        "description": "Studied Computer Science and Engineering.",
        "institution_logo": "https://example.com/logo.png",
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
