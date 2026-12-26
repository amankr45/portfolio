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
            incoming_techs = [t.technology for t in data.technologies]
            existing_techs = [t.technology for t in project.technologies]
            if incoming_techs != existing_techs:
                existing_by_value: dict[str, list[ProjectTechnology]] = {}
                for row in project.technologies:
                    existing_by_value.setdefault(row.technology, []).append(row)

                retained: list[ProjectTechnology] = []
                for tech_value in incoming_techs:
                    bucket = existing_by_value.get(tech_value)
                    if bucket:
                        retained.append(bucket.pop(0))
                    else:
                        retained.append(
                            ProjectTechnology(
                                technology=tech_value,
                            )
                        )

                project.technologies[:] = retained

        if "highlights" in updates and data.highlights is not None:
            incoming_highlights = [h.highlight for h in data.highlights]
            existing_highlights = [h.highlight for h in project.highlights]
            if incoming_highlights != existing_highlights:
                existing_count = len(project.highlights)
                incoming_count = len(incoming_highlights)

                for idx in range(min(existing_count, incoming_count)):
                    if project.highlights[idx].highlight != incoming_highlights[idx]:
                        project.highlights[idx].highlight = incoming_highlights[idx]

                if incoming_count < existing_count:
                    del project.highlights[incoming_count:]
                elif incoming_count > existing_count:
                    for highlight_text in incoming_highlights[existing_count:]:
                        project.highlights.append(
                            ProjectHighlight(
                                highlight=highlight_text,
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