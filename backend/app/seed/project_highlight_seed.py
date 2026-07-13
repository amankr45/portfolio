"""
Project Highlight Seeder

Seeds default project highlights.
"""

import logging

from sqlalchemy.orm import Session

from app.models.project_highlight import ProjectHighlight
from app.repositories.project_highlight_repository import (
    ProjectHighlightRepository,
)
from app.repositories.project_repository import ProjectRepository
from app.seed.utils import log_skip, log_success
from app.seed_data.project_highlights import (
    PROJECT_HIGHLIGHTS,
)

logger = logging.getLogger(__name__)


def seed_project_highlights(
    db: Session,
) -> None:
    """
    Seed default project highlights.
    """

    highlight_repository = ProjectHighlightRepository(db)
    project_repository = ProjectRepository(db)

    if highlight_repository.count() > 0:
        log_skip("Project highlights")
        return

    projects = {
        project.code_name: project
        for project in project_repository.find_all_ordered()
    }

    highlights = []

    for item in PROJECT_HIGHLIGHTS:
        project = projects.get(item["project"])

        if project is None:
            logger.warning(
                "Project '%s' not found. Skipping highlight.",
                item["project"],
            )
            continue

        highlights.append(
            ProjectHighlight(
                highlight=item["highlight"],
                project=project,
            )
        )

    db.add_all(highlights)
    db.commit()

    log_success(
        "project highlights",
        len(highlights),
    )