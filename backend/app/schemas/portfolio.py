"""
Portfolio Schemas
"""

from pydantic import BaseModel

from app.schemas.achievement import AchievementResponse
from app.schemas.personal_info import PersonalInfoResponse
from app.schemas.project import ProjectResponse
from app.schemas.skill_category import SkillCategoryResponse


class PortfolioResponse(BaseModel):
    """
    Complete portfolio response.
    """

    personal_info: PersonalInfoResponse | None

    projects: list[ProjectResponse]

    skills: list[SkillCategoryResponse]

    achievements: list[AchievementResponse]
