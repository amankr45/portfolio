"""
Portfolio Service

Aggregates all portfolio data.
"""

from app.schemas.portfolio import PortfolioResponse
from app.services.achievement_service import AchievementService
from app.services.certificate_service import CertificateService
from app.services.education_service import EducationService
from app.services.experience_service import ExperienceService
from app.services.personal_info_service import PersonalInfoService
from app.services.project_service import ProjectService
from app.services.skill_category_service import SkillCategoryService
from app.services.social_link_service import SocialLinkService


class PortfolioService:
    """
    Portfolio Service.
    """

    def __init__(
        self,
        personal_info_service: PersonalInfoService,
        project_service: ProjectService,
        skill_category_service: SkillCategoryService,
        achievement_service: AchievementService,
        experience_service: ExperienceService,
        education_service: EducationService,
        certificate_service: CertificateService,
        social_link_service: SocialLinkService,
    ):
        self.personal_info_service = personal_info_service
        self.project_service = project_service
        self.skill_category_service = skill_category_service
        self.achievement_service = achievement_service
        self.experience_service = experience_service
        self.education_service = education_service
        self.certificate_service = certificate_service
        self.social_link_service = social_link_service

    def get_portfolio(
        self,
    ) -> PortfolioResponse:
        """
        Return complete portfolio.
        """

        return PortfolioResponse(
            personal_info=self.personal_info_service.get_profile(),
            projects=self.project_service.find_all(),
            skills=self.skill_category_service.get_skill_categories(),
            achievements=self.achievement_service.find_all(),
            experiences=self.experience_service.find_all(),
            educations=self.education_service.find_all(),
            certificates=self.certificate_service.find_all(),
            social_links=self.social_link_service.find_all(),
        )
