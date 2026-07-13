"""
Certificate Service

Business logic for Certificate.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.certificate import Certificate
from app.repositories.certificate_repository import (
    CertificateRepository,
)
from app.schemas.certificate import (
    CertificateCreate,
)


class CertificateService:
    """
    Service for Certificate.
    """

    def __init__(
        self,
        repository: CertificateRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: CertificateCreate,
    ) -> Certificate:
        """
        Save a new certificate.
        """

        existing = self.repository.find_by_title(
            data.title,
        )

        if existing:
            raise DuplicateResourceException(
                "Certificate already exists."
            )

        certificate = Certificate(
            title=data.title,
            issuer=data.issuer,
            issue_date=data.issue_date,
            expiry_date=data.expiry_date,
            credential_id=data.credential_id,
            credential_url=(
                str(data.credential_url)
                if data.credential_url
                else None
            ),
            image_url=(
                str(data.image_url)
                if data.image_url
                else None
            ),
            featured=data.featured,
            display_order=data.display_order,
        )

        return self.repository.save(
            certificate,
        )

    def find_all(
        self,
    ) -> list[Certificate]:
        """
        Return all certificates.
        """

        return self.repository.find_all_ordered()

    def find_featured(
        self,
    ) -> list[Certificate]:
        """
        Return featured certificates.
        """

        return self.repository.find_featured()

    def find_by_id(
        self,
        certificate_id: int,
    ) -> Certificate:
        """
        Find certificate by id.
        """

        certificate = self.repository.find_by_id(
            certificate_id,
        )

        if certificate is None:
            raise ResourceNotFoundException(
                "Certificate not found."
            )

        return certificate

    def delete(
        self,
        certificate: Certificate,
    ) -> None:
        """
        Delete certificate.
        """

        self.repository.delete(
            certificate,
        )