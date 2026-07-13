"""
Project Technology Repository

Database operations for Project Technology.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project_technology import (
    ProjectTechnology,
)
from app.repositories.base_repository import (
    BaseRepository,
)


class ProjectTechnologyRepository(
    BaseRepository[ProjectTechnology],
):
    """
    Repository for Project Technology.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            ProjectTechnology,
        )

    def find_by_project_id(
        self,
        project_id: int,
    ) -> list[ProjectTechnology]:
        """
        Return technologies of a project.
        """

        stmt = (
            select(ProjectTechnology)
            .where(
                ProjectTechnology.project_id
                == project_id,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )