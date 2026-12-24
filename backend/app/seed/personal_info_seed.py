"""
Personal Information Seeder

Seeds default personal information.
"""

from sqlalchemy.orm import Session

from app.models.personal_info import PersonalInfo
from app.repositories.personal_info_repository import (
    PersonalInfoRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
)


def seed_personal_info(
    db: Session,
) -> None:
    """
    Seed default personal info.
    """

    repository = PersonalInfoRepository(db)

    if repository.get_profile() is not None:
        log_skip("Personal Info")
        return

    profile = PersonalInfo(
        name="Aman Kumar",
        tagline="CS Undergrad & Full-Stack Developer",
        hero_title="Crafting, Efficient, Code",
        hero_description=(
            "Computer Science undergraduate with a passion for building "
            "high-performance web applications and solving complex algorithmic "
            "challenges. Transforming logic into elegant, scalable solutions."
        ),
        email="amankrpes@gmail.com",
        github="https://github.com/amankr45",
        linkedin="https://linkedin.com/in/aman-kumar-nistcse",
        location="India",
        resume_url="https://github.com/amankr45",
        status="OPEN_TO_WORK",
    )

    repository.save(profile)

    log_success(
        "personal info",
        1,
    )
