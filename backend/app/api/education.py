"""
Education API

REST API endpoints for Education.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.repositories.education_repository import (
    EducationRepository,
)
from app.schemas.education import (
    EducationCreate,
    EducationResponse,
    EducationUpdate,
)
from app.services.education_service import (
    EducationService,
)

router = APIRouter(
    prefix="/educations",
    tags=["Educations"],
)


def get_service(
    db: Session = Depends(get_db),
) -> EducationService:
    """
    Return EducationService instance.
    """

    repository = EducationRepository(db)

    return EducationService(repository)


@router.post(
    "",
    response_model=EducationResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_education(
    data: EducationCreate,
    service: EducationService = Depends(get_service),
):
    """
    Create a new education record.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[EducationResponse],
)
def get_educations(
    service: EducationService = Depends(get_service),
):
    """
    Return all education records.
    """

    return service.find_all()


@router.get(
    "/{education_id}",
    response_model=EducationResponse,
)
def get_education(
    education_id: int,
    service: EducationService = Depends(get_service),
):
    """
    Return education by id.
    """

    return service.find_by_id(
        education_id,
    )


@router.patch(
    "/{education_id}",
    response_model=EducationResponse,
    dependencies=[Depends(require_admin)],
)
def update_education(
    education_id: int,
    data: EducationUpdate,
    service: EducationService = Depends(get_service),
):
    """
    Update education record.
    """

    return service.update(
        education_id,
        data,
    )


@router.delete(
    "/{education_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_education(
    education_id: int,
    service: EducationService = Depends(get_service),
):
    """
    Delete education.
    """

    education = service.find_by_id(
        education_id,
    )

    service.delete(
        education,
    )