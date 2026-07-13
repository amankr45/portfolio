"""
Portfolio Service

Aggregates all portfolio data.
"""

from app.schemas.portfolio import PortfolioResponse
from app.services.achievement_service import AchievementService
from app.services.contact_service import ContactService
from app.services.personal_info_service import PersonalInfoService
from app.services.project_service import ProjectService
from app.services.skill_category_service import SkillCategoryService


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
    ):
        self.personal_info_service = personal_info_service
        self.project_service = project_service
        self.skill_category_service = skill_category_service
        self.achievement_service = achievement_service

    def get_portfolio(
        self,
    ) -> PortfolioResponse:
        """
        Return complete portfolio.
        """

        return PortfolioResponse(
            personal_info=self.personal_info_service.get_profile(),
            projects=self.project_service.get_projects(),
            skills=self.skill_category_service.get_skill_categories(),
            achievements=self.achievement_service.get_achievements(),
        )