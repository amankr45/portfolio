"""
Education Seeder

Seeds default education records.
"""

import logging

from sqlalchemy.orm import Session

from app.models.education import Education
from app.repositories.education_repository import (
    EducationRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
    parse_seed_date,
)
from app.seed_data.education import EDUCATIONS

logger = logging.getLogger(__name__)


def seed_education(
    db: Session,
) -> None:
    """
    Seed default education records.
    """

    repository = EducationRepository(db)

    if repository.count() > 0:
        log_skip("Educations")
        return

    educations = [
        Education(
            institution_name=item["institution_name"],
            degree=item["degree"],
            field_of_study=item["field_of_study"],
            location=item["location"],
            start_date=parse_seed_date(item["start_date"]),
            end_date=parse_seed_date(item["end_date"]),
            currently_studying=item["currently_studying"],
            grade=item["grade"],
            description=item["description"],
            institution_logo=item["institution_logo"],
            display_order=item["display_order"],
        )
        for item in EDUCATIONS
    ]

    db.add_all(educations)
    db.commit()

    log_success(
        "educations",
        len(educations),
    )