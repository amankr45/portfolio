"""
Project Service

Business logic for Project.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.project import Project
from app.models.project_highlight import (
    ProjectHighlight,
)
from app.models.project_technology import (
    ProjectTechnology,
)
from app.repositories.project_repository import (
    ProjectRepository,
)
from app.schemas.project import ProjectCreate


class ProjectService:
    """
    Service for Project.
    """

    def __init__(
        self,
        repository: ProjectRepository,
    ):
        self.repository = repository

    def save(
        self,
        data: ProjectCreate,
    ) -> Project:
        """
        Save a new project with technologies and highlights.
        """

        existing_project = self.repository.find_by_code_name(
            data.code_name,
        )

        if existing_project:
            raise DuplicateResourceException(
                "Project with this code name already exists."
            )

        project = Project(
            title=data.title,
            code_name=data.code_name,
            description=data.description,
            github_url=str(data.github_url),
            live_url=(
                str(data.live_url)
                if data.live_url
                else None
            ),
            image_url=(
                str(data.image_url)
                if data.image_url
                else None
            ),
            status=data.status,
            featured=data.featured,
            display_order=data.display_order,
        )

        for technology in data.technologies:
            project.technologies.append(
                ProjectTechnology(
                    technology=technology.technology,
                )
            )

        for highlight in data.highlights:
            project.highlights.append(
                ProjectHighlight(
                    highlight=highlight.highlight,
                )
            )

        return self.repository.save(
            project,
        )

    def find_all(
        self,
    ) -> list[Project]:
        """
        Return all projects.
        """

        return self.repository.find_all_ordered()

    def find_featured(
        self,
    ) -> list[Project]:
        """
        Return featured projects.
        """

        return self.repository.find_featured()

    def find_by_id(
        self,
        project_id: int,
    ) -> Project:
        """
        Find project by id.
        """

        project = self.repository.find_by_id(
            project_id,
        )

        if project is None:
            raise ResourceNotFoundException(
                "Project not found."
            )

        return project

    def delete(
        self,
        project: Project,
    ) -> None:
        """
        Delete project.
        """

        self.repository.delete(
            project,
        )