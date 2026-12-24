"""
Project Repository

Database operations for Project.
"""

from sqlalchemy import select
from sqlalchemy.orm import (
    Session,
    selectinload,
)

from app.models.project import Project
from app.repositories.base_repository import FeaturedRepository


PROJECT_LOAD_OPTIONS = (
    selectinload(Project.technologies),
    selectinload(Project.highlights),
)


class ProjectRepository(
    FeaturedRepository[Project],
):
    """
    Repository for Project.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            Project,
            load_options=PROJECT_LOAD_OPTIONS,
        )

    def find_by_code_name(
        self,
        code_name: str,
    ) -> Project | None:
        """
        Find project by code name.
        """

        stmt = (
            select(Project)
            .where(
                Project.code_name == code_name,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()