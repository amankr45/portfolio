"""
Skill API

REST API endpoints for Skills.
"""

from fastapi import APIRouter, Depends, status

from app.core.auth import require_admin
from app.core.dependencies import get_skill_service
from app.core.security import require_admin
from app.schemas.skill import (
    SkillCreate,
    SkillResponse,
    SkillUpdate,
)
from app.services.skill_service import (
    SkillService,
)

router = APIRouter(
    tags=["Skills"],
)


@router.post(
    "/skill-categories/{category_id}/skills",
    response_model=SkillResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_skill(
    category_id: int,
    skill: SkillCreate,
    service: SkillService = Depends(
        get_skill_service,
    ),
):
    """
    Create a skill under a category.
    """

    return service.save(
        category_id,
        skill,
    )


@router.get(
    "/skill-categories/{category_id}/skills",
    response_model=list[SkillResponse],
)
def get_skills_by_category(
    category_id: int,
    service: SkillService = Depends(
        get_skill_service,
    ),
):
    """
    Return all skills of a category.
    """

    return service.find_by_category(
        category_id,
    )


@router.patch(
    "/skills/{skill_id}",
    response_model=SkillResponse,
    dependencies=[Depends(require_admin)],
)
def update_skill(
    skill_id: int,
    skill: SkillUpdate,
    service: SkillService = Depends(
        get_skill_service,
    ),
):
    """
    Update a skill by id.
    """

    return service.update(
        skill_id,
        skill,
    )


@router.delete(
    "/skills/{skill_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_skill(
    skill_id: int,
    service: SkillService = Depends(
        get_skill_service,
    ),
):
    """
    Delete a skill by id.
    """

    skill = service.find_by_id(skill_id)
    service.delete(skill)