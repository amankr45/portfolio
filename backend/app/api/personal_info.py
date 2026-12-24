"""
Personal Information API
"""

from fastapi import APIRouter, Depends, status
from app.core.auth import require_admin
from app.core.dependencies import get_personal_info_service
from app.core.security import require_admin
from app.schemas.personal_info import (
    PersonalInfoCreate,
    PersonalInfoResponse,
    PersonalInfoUpdate,
)
from app.services.personal_info_service import (
    PersonalInfoService,
)

router = APIRouter(
    prefix="/personal-info",
    tags=["Personal Information"],
)


@router.post(
    "",
    response_model=PersonalInfoResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_profile(
    data: PersonalInfoCreate,
    service: PersonalInfoService = Depends(
        get_personal_info_service,
    ),
):
    """
    Create personal profile.
    """

    return service.save(data)


@router.put(
    "",
    response_model=PersonalInfoResponse,
    dependencies=[Depends(require_admin)],
)
def update_profile(
    data: PersonalInfoUpdate,
    service: PersonalInfoService = Depends(
        get_personal_info_service,
    ),
):
    """
    Update personal profile.
    """

    return service.update(data)


@router.get(
    "",
    response_model=PersonalInfoResponse,
)
def get_profile(
    service: PersonalInfoService = Depends(
        get_personal_info_service,
    ),
):
    """
    Return personal profile.
    """

    return service.get_profile()