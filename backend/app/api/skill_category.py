"""
Skill Category API

REST API endpoints for Skill Categories.
"""

from fastapi import APIRouter, Depends,  status

from app.core.auth import require_admin
from app.core.dependencies import get_skill_category_service
from app.core.security import require_admin
from app.schemas.skill_category import (
    SkillCategoryCreate,
    SkillCategoryResponse,
    SkillCategoryUpdate,
)
from app.services.skill_category_service import (
    SkillCategoryService,
)

router = APIRouter(
    prefix="/skill-categories",
    tags=["Skill Categories"],
)


@router.post(
    "",
    response_model=SkillCategoryResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_skill_category(
    data: SkillCategoryCreate,
    service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
):
    """
    Create a skill category.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[SkillCategoryResponse],
)
def get_skill_categories(
    service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
):
    """
    Return all skill categories.
    """

    return service.find_all()


@router.get(
    "/{category_id}",
    response_model=SkillCategoryResponse,
)
def get_skill_category(
    category_id: int,
    service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
):
    """
    Return category by id.
    """

    return service.find_by_id(category_id)


@router.patch(
    "/{category_id}",
    response_model=SkillCategoryResponse,
    dependencies=[Depends(require_admin)],
)
def update_skill_category(
    category_id: int,
    data: SkillCategoryUpdate,
    service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
):
    """
    Update a skill category.
    """

    return service.update(category_id, data)


@router.delete(
    "/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_skill_category(
    category_id: int,
    service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
):
    """
    Delete a skill category.
    """

    category = service.find_by_id(category_id)

    service.delete(category)