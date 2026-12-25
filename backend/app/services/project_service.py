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
from app.schemas.project import ProjectCreate, ProjectUpdate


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
            is_published=data.is_published,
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

    def find_public(
        self,
    ) -> list[Project]:
        """
        Return publicly visible projects (published and not DRAFT/ARCHIVED).
        """

        return self.repository.find_public_ordered()

    def find_featured(
        self,
    ) -> list[Project]:
        """
        Return featured projects.
        """

        return self.repository.find_featured()

    def find_public_featured(
        self,
    ) -> list[Project]:
        """
        Return publicly visible featured projects.
        """

        return self.repository.find_public_featured()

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

    def update(
        self,
        project_id: int,
        data: ProjectUpdate,
    ) -> Project:
        """
        Update project in place.
        """

        project = self.find_by_id(project_id)
        updates = data.model_dump(exclude_unset=True)

        if "code_name" in updates and updates["code_name"] != project.code_name:
            existing = self.repository.find_by_code_name(updates["code_name"])
            if existing and existing.id != project.id:
                raise DuplicateResourceException(
                    "Project with this code name already exists."
                )

        url_fields = {"github_url", "live_url", "image_url"}
        for field, value in updates.items():
            if field in {"technologies", "highlights"}:
                continue
            if field in url_fields:
                setattr(project, field, str(value) if value is not None else None)
            else:
                setattr(project, field, value)

        if "technologies" in updates and data.technologies is not None:
            project.technologies.clear()
            for technology in data.technologies:
                project.technologies.append(
                    ProjectTechnology(
                        technology=technology.technology,
                    )
                )

        if "highlights" in updates and data.highlights is not None:
            project.highlights.clear()
            for highlight in data.highlights:
                project.highlights.append(
                    ProjectHighlight(
                        highlight=highlight.highlight,
                    )
                )

        return self.repository.update(project)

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