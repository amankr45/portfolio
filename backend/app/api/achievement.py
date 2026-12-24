"""
Achievement API

REST API endpoints for Achievement.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.repositories.achievement_repository import (
    AchievementRepository,
)
from app.schemas.achievement import (
    AchievementCreate,
    AchievementResponse,
    AchievementUpdate,
)
from app.services.achievement_service import (
    AchievementService,
)

router = APIRouter(
    prefix="/achievements",
    tags=["Achievements"],
)


def get_service(
    db: Session = Depends(get_db),
) -> AchievementService:
    """
    Return AchievementService instance.
    """

    repository = AchievementRepository(db)

    return AchievementService(repository)


@router.post(
    "",
    response_model=AchievementResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_achievement(
    data: AchievementCreate,
    service: AchievementService = Depends(get_service),
):
    """
    Create a new achievement.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[AchievementResponse],
)
def get_achievements(
    service: AchievementService = Depends(get_service),
):
    """
    Return all achievements.
    """

    return service.find_all()


@router.get(
    "/featured",
    response_model=list[AchievementResponse],
)
def get_featured_achievements(
    service: AchievementService = Depends(get_service),
):
    """
    Return featured achievements.
    """

    return service.find_featured()


@router.get(
    "/{achievement_id}",
    response_model=AchievementResponse,
)
def get_achievement(
    achievement_id: int,
    service: AchievementService = Depends(get_service),
):
    """
    Return achievement by id.
    """

    return service.find_by_id(
        achievement_id,
    )


@router.patch(
    "/{achievement_id}",
    response_model=AchievementResponse,
    dependencies=[Depends(require_admin)],
)
def update_achievement(
    achievement_id: int,
    data: AchievementUpdate,
    service: AchievementService = Depends(get_service),
):
    """
    Update achievement.
    """

    return service.update(
        achievement_id,
        data,
    )


@router.delete(
    "/{achievement_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_achievement(
    achievement_id: int,
    service: AchievementService = Depends(get_service),
):
    """
    Delete achievement.
    """

    achievement = service.find_by_id(
        achievement_id,
    )

    service.delete(
        achievement,
    )