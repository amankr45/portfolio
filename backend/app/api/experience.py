"""
Experience API

REST API endpoints for Experience.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.repositories.experience_repository import (
    ExperienceRepository,
)
from app.schemas.experience import (
    ExperienceCreate,
    ExperienceResponse,
    ExperienceUpdate,
)
from app.services.experience_service import (
    ExperienceService,
)

router = APIRouter(
    prefix="/experiences",
    tags=["Experiences"],
)


def get_service(
    db: Session = Depends(get_db),
) -> ExperienceService:
    """
    Return ExperienceService instance.
    """

    repository = ExperienceRepository(db)

    return ExperienceService(repository)


@router.post(
    "",
    response_model=ExperienceResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_experience(
    data: ExperienceCreate,
    service: ExperienceService = Depends(get_service),
):
    """
    Create a new experience.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[ExperienceResponse],
)
def get_experiences(
    service: ExperienceService = Depends(get_service),
):
    """
    Return all experiences.
    """

    return service.find_all()


@router.get(
    "/{experience_id}",
    response_model=ExperienceResponse,
)
def get_experience(
    experience_id: int,
    service: ExperienceService = Depends(get_service),
):
    """
    Return experience by id.
    """

    return service.find_by_id(
        experience_id,
    )


@router.patch(
    "/{experience_id}",
    response_model=ExperienceResponse,
    dependencies=[Depends(require_admin)],
)
def update_experience(
    experience_id: int,
    data: ExperienceUpdate,
    service: ExperienceService = Depends(get_service),
):
    """
    Update experience.
    """

    return service.update(
        experience_id,
        data,
    )


@router.delete(
    "/{experience_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_experience(
    experience_id: int,
    service: ExperienceService = Depends(get_service),
):
    """
    Delete experience.
    """

    experience = service.find_by_id(
        experience_id,
    )

    service.delete(
        experience,
    )