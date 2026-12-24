"""
Project Seeder

Seeds default projects.
"""

import logging

from sqlalchemy.orm import Session

from app.models.project import Project
from app.repositories.project_repository import ProjectRepository
from app.seed.utils import log_skip, log_success
from app.seed_data.projects import PROJECTS

logger = logging.getLogger(__name__)


def seed_projects(db: Session) -> None:
    """
    Seed default projects.
    """

    repository = ProjectRepository(db)

    if repository.count() > 0:
        log_skip("Projects")
        return

    projects = [
        Project(
            title=item["title"],
            code_name=item["code_name"],
            description=item["description"],
            github_url=item["github_url"],
            live_url=item["live_url"],
            image_url=item["image_url"],
            status=item["status"],
            featured=item["featured"],
            display_order=item["display_order"],
        )
        for item in PROJECTS
    ]

    db.add_all(projects)
    db.commit()

    log_success(
        "projects",
        len(projects),
    )
