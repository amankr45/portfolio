"""
Experience Seeder

Seeds default experiences.
"""

import logging

from sqlalchemy.orm import Session

from app.models.experience import Experience
from app.repositories.experience_repository import (
    ExperienceRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
    parse_seed_date,
)
from app.seed_data.experiences import EXPERIENCES

logger = logging.getLogger(__name__)


def seed_experiences(
    db: Session,
) -> None:
    """
    Seed default experiences.
    """

    repository = ExperienceRepository(db)

    if repository.count() > 0:
        log_skip("Experiences")
        return

    experiences = [
        Experience(
            company_name=item["company_name"],
            position=item["position"],
            employment_type=item["employment_type"],
            location=item["location"],
            start_date=parse_seed_date(item["start_date"]),
            end_date=parse_seed_date(item["end_date"]),
            currently_working=item["currently_working"],
            description=item["description"],
            company_logo=item["company_logo"],
            display_order=item["display_order"],
        )
        for item in EXPERIENCES
    ]

    db.add_all(experiences)
    db.commit()

    log_success(
        "experiences",
        len(experiences),
    )