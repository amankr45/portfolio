"""
Certificate test data factory.
"""


def certificate_factory(
    **overrides,
):
    """
    Build a Certificate payload.
    """

    payload = {
        "title": "AWS Certified Developer",
        "issuer": "Amazon Web Services",
        "issue_date": "2024-01-15",
        "expiry_date": "2027-01-15",
        "credential_id": "AWS-123456",
        "credential_url": "https://example.com/certificate",
        "image_url": "https://example.com/certificate.png",
        "featured": True,
        "display_order": 1,
    }

    payload.update(overrides)

    return payload
