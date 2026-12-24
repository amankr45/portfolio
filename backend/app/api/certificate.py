"""
Certificate API

REST API endpoints for Certificate.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.repositories.certificate_repository import (
    CertificateRepository,
)
from app.schemas.certificate import (
    CertificateCreate,
    CertificateResponse,
    CertificateUpdate,
)
from app.services.certificate_service import (
    CertificateService,
)

router = APIRouter(
    prefix="/certificates",
    tags=["Certificates"],
)


def get_service(
    db: Session = Depends(get_db),
) -> CertificateService:
    """
    Return CertificateService instance.
    """

    repository = CertificateRepository(db)

    return CertificateService(repository)


@router.post(
    "",
    response_model=CertificateResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_certificate(
    data: CertificateCreate,
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Create a new certificate.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[CertificateResponse],
)
def get_certificates(
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Return all certificates.
    """

    return service.find_all()


@router.get(
    "/featured",
    response_model=list[CertificateResponse],
)
def get_featured_certificates(
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Return featured certificates.
    """

    return service.find_featured()


@router.get(
    "/{certificate_id}",
    response_model=CertificateResponse,
)
def get_certificate(
    certificate_id: int,
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Return certificate by id.
    """

    return service.find_by_id(
        certificate_id,
    )


@router.patch(
    "/{certificate_id}",
    response_model=CertificateResponse,
    dependencies=[Depends(require_admin)],
)
def update_certificate(
    certificate_id: int,
    data: CertificateUpdate,
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Update certificate.
    """

    return service.update(
        certificate_id,
        data,
    )


@router.delete(
    "/{certificate_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_certificate(
    certificate_id: int,
    service: CertificateService = Depends(
        get_service,
    ),
):
    """
    Delete certificate.
    """

    certificate = service.find_by_id(
        certificate_id,
    )

    service.delete(
        certificate,
    )