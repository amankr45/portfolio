"""
Application Dependencies

Centralized dependency injection for repositories
and services.
"""

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db

from app.repositories.achievement_repository import (
    AchievementRepository,
)
from app.repositories.certificate_repository import (
    CertificateRepository,
)
from app.repositories.contact_repository import (
    ContactRepository,
)
from app.repositories.education_repository import (
    EducationRepository,
)
from app.repositories.experience_repository import (
    ExperienceRepository,
)
from app.repositories.personal_info_repository import (
    PersonalInfoRepository,
)
from app.repositories.project_repository import (
    ProjectRepository,
)
from app.repositories.skill_category_repository import (
    SkillCategoryRepository,
)
from app.repositories.skill_repository import (
    SkillRepository,
)
from app.repositories.social_link_repository import (
    SocialLinkRepository,
)

from app.services.achievement_service import (
    AchievementService,
)
from app.services.certificate_service import (
    CertificateService,
)
from app.services.contact_service import (
    ContactService,
)
from app.services.education_service import (
    EducationService,
)
from app.services.experience_service import (
    ExperienceService,
)
from app.services.personal_info_service import (
    PersonalInfoService,
)
from app.services.portfolio_service import (
    PortfolioService,
)
from app.services.project_service import (
    ProjectService,
)
from app.services.skill_category_service import (
    SkillCategoryService,
)
from app.services.skill_service import (
    SkillService,
)
from app.services.social_link_service import (
    SocialLinkService,
)


def get_contact_service(
    db: Session = Depends(get_db),
) -> ContactService:
    """
    Dependency for ContactService.
    """

    return ContactService(
        ContactRepository(db),
    )


def get_personal_info_service(
    db: Session = Depends(get_db),
) -> PersonalInfoService:
    """
    Dependency for PersonalInfoService.
    """

    return PersonalInfoService(
        PersonalInfoRepository(db),
    )


def get_project_service(
    db: Session = Depends(get_db),
) -> ProjectService:
    """
    Dependency for ProjectService.
    """

    return ProjectService(
        ProjectRepository(db),
    )


def get_certificate_service(
    db: Session = Depends(get_db),
) -> CertificateService:
    """
    Dependency for CertificateService.
    """

    return CertificateService(
        CertificateRepository(db),
    )


def get_experience_service(
    db: Session = Depends(get_db),
) -> ExperienceService:
    """
    Dependency for ExperienceService.
    """

    return ExperienceService(
        ExperienceRepository(db),
    )


def get_education_service(
    db: Session = Depends(get_db),
) -> EducationService:
    """
    Dependency for EducationService.
    """

    return EducationService(
        EducationRepository(db),
    )


def get_social_link_service(
    db: Session = Depends(get_db),
) -> SocialLinkService:
    """
    Dependency for SocialLinkService.
    """

    return SocialLinkService(
        SocialLinkRepository(db),
    )


def get_skill_category_service(
    db: Session = Depends(get_db),
) -> SkillCategoryService:
    """
    Dependency for SkillCategoryService.
    """

    return SkillCategoryService(
        SkillCategoryRepository(db),
    )


def get_skill_service(
    db: Session = Depends(get_db),
) -> SkillService:
    """
    Dependency for SkillService.
    """

    return SkillService(
        SkillRepository(db),
        SkillCategoryRepository(db),
    )


def get_achievement_service(
    db: Session = Depends(get_db),
) -> AchievementService:
    """
    Dependency for AchievementService.
    """

    return AchievementService(
        AchievementRepository(db),
    )


def get_portfolio_service(
    personal_info_service: PersonalInfoService = Depends(
        get_personal_info_service,
    ),
    project_service: ProjectService = Depends(
        get_project_service,
    ),
    skill_category_service: SkillCategoryService = Depends(
        get_skill_category_service,
    ),
    achievement_service: AchievementService = Depends(
        get_achievement_service,
    ),
    experience_service: ExperienceService = Depends(
        get_experience_service,
    ),
    education_service: EducationService = Depends(
        get_education_service,
    ),
    certificate_service: CertificateService = Depends(
        get_certificate_service,
    ),
    social_link_service: SocialLinkService = Depends(
        get_social_link_service,
    ),
) -> PortfolioService:
    """
    Dependency for PortfolioService.
    """

    return PortfolioService(
        personal_info_service,
        project_service,
        skill_category_service,
        achievement_service,
        experience_service,
        education_service,
        certificate_service,
        social_link_service,
    )