"""
Project Repository

Database operations for Project.
"""

from sqlalchemy import func, select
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

HIDDEN_PUBLIC_STATUSES = (
    "DRAFT",
    "ARCHIVED",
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

    def find_public_ordered(
        self,
    ) -> list[Project]:
        """
        Return publicly visible projects ordered by display order.
        Excludes unpublished projects and projects with DRAFT or ARCHIVED status.
        """

        stmt = (
            select(Project)
            .where(
                Project.is_published.is_(True),
                func.upper(Project.status).notin_(HIDDEN_PUBLIC_STATUSES),
            )
            .order_by(
                Project.display_order,
            )
            .options(
                *self.load_options,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def find_public_featured(
        self,
    ) -> list[Project]:
        """
        Return publicly visible featured projects ordered by display order.
        """

        stmt = (
            select(Project)
            .where(
                Project.featured.is_(True),
                Project.is_published.is_(True),
                func.upper(Project.status).notin_(HIDDEN_PUBLIC_STATUSES),
            )
            .order_by(
                Project.display_order,
            )
            .options(
                *self.load_options,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )