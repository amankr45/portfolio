"""
Portfolio Schemas
"""

from pydantic import BaseModel, Field

from app.schemas.achievement import AchievementResponse
from app.schemas.certificate import CertificateResponse
from app.schemas.education import EducationResponse
from app.schemas.experience import ExperienceResponse
from app.schemas.personal_info import PersonalInfoResponse
from app.schemas.project import ProjectResponse
from app.schemas.skill_category import SkillCategoryResponse
from app.schemas.social_link import SocialLinkResponse


class PortfolioResponse(BaseModel):
    """
    Complete portfolio response.
    """

    personal_info: PersonalInfoResponse | None

    projects: list[ProjectResponse]

    skills: list[SkillCategoryResponse]

    achievements: list[AchievementResponse]

    experiences: list[ExperienceResponse] = Field(default_factory=list)

    educations: list[EducationResponse] = Field(default_factory=list)

    certificates: list[CertificateResponse] = Field(default_factory=list)

    social_links: list[SocialLinkResponse] = Field(default_factory=list)
