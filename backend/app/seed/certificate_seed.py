"""
Certificate Seeder

Seeds default certificates.
"""

import logging

from sqlalchemy.orm import Session

from app.models.certificate import Certificate
from app.repositories.certificate_repository import (
    CertificateRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
    parse_seed_date,
)
from app.seed_data.certificates import (
    CERTIFICATES,
)

logger = logging.getLogger(__name__)


def seed_certificates(
    db: Session,
) -> None:
    """
    Seed default certificates.
    """

    repository = CertificateRepository(db)

    if repository.count() > 0:
        log_skip("Certificates")
        return

    certificates = [
        Certificate(
            title=item["title"],
            issuer=item["issuer"],
            issue_date=parse_seed_date(item["issue_date"]),
            expiry_date=parse_seed_date(item["expiry_date"]),
            credential_id=item["credential_id"],
            credential_url=item["credential_url"],
            image_url=item["image_url"],
            featured=item["featured"],
            display_order=item["display_order"],
        )
        for item in CERTIFICATES
    ]

    db.add_all(certificates)
    db.commit()

    log_success(
        "certificates",
        len(certificates),
    )