"""
Database Seeder

Main orchestrator for all application seeders.
"""

import app.models

from sqlalchemy.orm import Session

from app.seed.achievement_seed import (
    seed_achievements,
)
from app.seed.certificate_seed import (
    seed_certificates,
)
from app.seed.education_seed import (
    seed_education,
)
from app.seed.experience_seed import (
    seed_experiences,
)
from app.seed.personal_info_seed import (
    seed_personal_info,
)
from app.seed.project_highlight_seed import (
    seed_project_highlights,
)
from app.seed.project_seed import (
    seed_projects,
)
from app.seed.project_technology_seed import (
    seed_project_technologies,
)
from app.seed.skill_category_seed import (
    seed_skill_categories,
)
from app.seed.skill_seed import (
    seed_skills,
)
from app.seed.social_link_seed import (
    seed_social_links,
)


def seed_database(
    db: Session,
) -> None:
    """
    Execute all seeders in the correct order.
    """

    seed_personal_info(db)

    seed_skill_categories(db)
    seed_skills(db)

    seed_projects(db)
    seed_project_technologies(db)
    seed_project_highlights(db)

    seed_experiences(db)
    seed_education(db)
    seed_certificates(db)
    seed_social_links(db)
    seed_achievements(db)