"""
Project Technology Seeder

Seeds default project technologies.
"""

import logging

from sqlalchemy.orm import Session

from app.models.project_technology import ProjectTechnology
from app.repositories.project_repository import ProjectRepository
from app.repositories.project_technology_repository import (
    ProjectTechnologyRepository,
)
from app.seed.utils import log_skip, log_success
from app.seed_data.project_technologies import (
    PROJECT_TECHNOLOGIES,
)

logger = logging.getLogger(__name__)


def seed_project_technologies(
    db: Session,
) -> None:
    """
    Seed default project technologies.
    """

    technology_repository = ProjectTechnologyRepository(db)
    project_repository = ProjectRepository(db)

    if technology_repository.count() > 0:
        log_skip("Project technologies")
        return

    projects = {
        project.code_name: project
        for project in project_repository.find_all_ordered()
    }

    technologies = []

    for item in PROJECT_TECHNOLOGIES:
        project = projects.get(item["project"])

        if project is None:
            logger.warning(
                "Project '%s' not found. Skipping technology '%s'.",
                item["project"],
                item["technology"],
            )
            continue

        technologies.append(
            ProjectTechnology(
                technology=item["technology"],
                project=project,
            )
        )

    db.add_all(technologies)
    db.commit()

    log_success(
        "project technologies",
        len(technologies),
    )