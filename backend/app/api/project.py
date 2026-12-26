"""
Project API

REST API endpoints for Project.
"""

from fastapi import APIRouter, Depends, status

from app.core.auth import require_admin
from app.core.dependencies import get_project_service
from app.core.security import require_admin
from app.schemas.project import (
    ProjectCreate,
    ProjectResponse,
    ProjectUpdate,
)
from app.services.project_service import (
    ProjectService,
)

router = APIRouter(
    prefix="/projects",
    tags=["Projects"],
)


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_project(
    project: ProjectCreate,
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Create a new project.
    """

    return service.save(project)


@router.get(
    "",
    response_model=list[ProjectResponse],
)
def get_projects(
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Return all projects.
    """

    return service.find_all()


@router.get(
    "/featured",
    response_model=list[ProjectResponse],
)
def get_featured_projects(
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Return publicly visible featured projects.
    """

    return service.find_public_featured()


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
def get_project_by_id(
    project_id: int,
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Return project by id.
    """

    return service.find_by_id(project_id)


@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[Depends(require_admin)],
)
def update_project(
    project_id: int,
    project: ProjectUpdate,
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Update project.
    """

    return service.update(project_id, project)


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_project(
    project_id: int,
    service: ProjectService = Depends(
        get_project_service,
    ),
):
    """
    Delete project.
    """

    project = service.find_by_id(project_id)

    service.delete(project)