"""
Personal Information test data factory.
"""


def personal_info_factory(
    **overrides,
):
    """
    Build a Personal Information payload.
    """

    payload = {
        "name": "Aman Kumar",
        "tagline": "Backend Developer",
        "hero_title": "FastAPI Developer",
        "hero_description": "I build scalable backend applications.",
        "email": "aman@example.com",
        "github": "https://github.com/amankr45",
        "linkedin": "https://linkedin.com/in/amankr45",
        "location": "India",
        "resume_url": "https://example.com/resume.pdf",
        "status": "Available for Work",
    }

    payload.update(overrides)

    return payload
