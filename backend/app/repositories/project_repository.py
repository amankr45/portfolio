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
from app.repositories.base_repository import BaseRepository

PROJECT_LOAD_OPTIONS = (
    selectinload(Project.technologies),
    selectinload(Project.highlights),
)


class ProjectRepository(
    BaseRepository[Project],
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
        )

    def find_by_code_name(
        self,
        code_name: str,
    ) -> Project | None:
        """
        Find project by code name.
        """

        stmt = select(Project).where(
            Project.code_name == code_name,
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_by_id(
        self,
        project_id: int,
    ) -> Project | None:
        """
        Find project by id.
        """

        stmt = (
            select(Project)
            .options(
                *PROJECT_LOAD_OPTIONS,
            )
            .where(
                Project.id == project_id,
            )
        )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_featured(
        self,
    ) -> list[Project]:
        """
        Return featured projects.
        """

        stmt = (
            select(Project)
            .options(
                *PROJECT_LOAD_OPTIONS,
            )
            .where(
                Project.featured.is_(True),
            )
            .order_by(
                Project.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            )
            .scalars()
            .all()
        )

    def find_all_ordered(
        self,
    ) -> list[Project]:
        """
        Return all projects ordered by display order.
        """

        stmt = (
            select(Project)
            .options(
                *PROJECT_LOAD_OPTIONS,
            )
            .order_by(
                Project.display_order,
            )
        )

        return list(
            self.db.execute(
                stmt,
            )
            .scalars()
            .all()
        )
