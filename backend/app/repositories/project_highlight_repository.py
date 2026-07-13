"""
Project Highlight Repository

Database operations for Project Highlight.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project_highlight import (
    ProjectHighlight,
)
from app.repositories.base_repository import (
    BaseRepository,
)


class ProjectHighlightRepository(
    BaseRepository[ProjectHighlight],
):
    """
    Repository for Project Highlight.
    """

    def __init__(
        self,
        db: Session,
    ):
        super().__init__(
            db,
            ProjectHighlight,
        )

    def find_by_project_id(
        self,
        project_id: int,
    ) -> list[ProjectHighlight]:
        """
        Return highlights of a project.
        """

        stmt = (
            select(ProjectHighlight)
            .where(
                ProjectHighlight.project_id
                == project_id,
            )
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )