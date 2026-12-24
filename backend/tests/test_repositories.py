"""
Repository Base Hierarchy Tests

Verify BaseRepository, OrderedRepository, FeaturedRepository inheritance,
ordering, featured filtering, and eager load_options behavior.
"""

from sqlalchemy import inspect
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.project_highlight import ProjectHighlight
from app.models.project_technology import ProjectTechnology
from app.models.skill import Skill
from app.models.skill_category import SkillCategory
from app.repositories.achievement_repository import AchievementRepository
from app.repositories.base_repository import (
    BaseRepository,
    FeaturedRepository,
    OrderedRepository,
)
from app.repositories.certificate_repository import CertificateRepository
from app.repositories.contact_repository import ContactRepository
from app.repositories.education_repository import EducationRepository
from app.repositories.experience_repository import ExperienceRepository
from app.repositories.personal_info_repository import PersonalInfoRepository
from app.repositories.project_highlight_repository import ProjectHighlightRepository
from app.repositories.project_repository import (
    PROJECT_LOAD_OPTIONS,
    ProjectRepository,
)
from app.repositories.project_technology_repository import ProjectTechnologyRepository
from app.repositories.skill_category_repository import (
    SKILL_CATEGORY_LOAD_OPTIONS,
    SkillCategoryRepository,
)
from app.repositories.skill_repository import SkillRepository
from app.repositories.social_link_repository import SocialLinkRepository


ORDERED_REPOSITORIES = (
    EducationRepository,
    ExperienceRepository,
    SkillCategoryRepository,
)

FEATURED_REPOSITORIES = (
    AchievementRepository,
    CertificateRepository,
    SocialLinkRepository,
    ProjectRepository,
)

BASE_ONLY_REPOSITORIES = (
    ContactRepository,
    PersonalInfoRepository,
    ProjectHighlightRepository,
    ProjectTechnologyRepository,
    SkillRepository,
)


def test_repository_inheritance_hierarchy():
    for repo_cls in ORDERED_REPOSITORIES:
        assert issubclass(repo_cls, OrderedRepository)
        assert not issubclass(repo_cls, FeaturedRepository)
        assert not hasattr(repo_cls, "find_featured")

    for repo_cls in FEATURED_REPOSITORIES:
        assert issubclass(repo_cls, FeaturedRepository)
        assert issubclass(repo_cls, OrderedRepository)

    for repo_cls in BASE_ONLY_REPOSITORIES:
        assert issubclass(repo_cls, BaseRepository)
        assert not issubclass(repo_cls, OrderedRepository)
        assert not issubclass(repo_cls, FeaturedRepository)
        assert not hasattr(repo_cls, "find_all_ordered")
        assert not hasattr(repo_cls, "find_featured")


def test_refactored_repositories_do_not_redefine_shared_methods():
    for repo_cls in (*ORDERED_REPOSITORIES, *FEATURED_REPOSITORIES):
        assert "find_by_id" not in repo_cls.__dict__
        assert "find_all_ordered" not in repo_cls.__dict__
        assert "find_featured" not in repo_cls.__dict__


def test_project_repository_ordering_featured_and_eager_loading(
    db_session: Session,
):
    repo = ProjectRepository(db_session)
    assert repo.load_options == PROJECT_LOAD_OPTIONS

    second = Project(
        title="Second Project",
        code_name="second-project",
        description="Second description",
        github_url="https://github.com/example/second",
        status="active",
        featured=True,
        display_order=2,
    )
    first = Project(
        title="First Project",
        code_name="first-project",
        description="First description",
        github_url="https://github.com/example/first",
        status="active",
        featured=False,
        display_order=1,
    )
    third = Project(
        title="Third Project",
        code_name="third-project",
        description="Third description",
        github_url="https://github.com/example/third",
        status="active",
        featured=True,
        display_order=0,
    )

    repo.save(second)
    repo.save(first)
    repo.save(third)
    third_id = third.id

    db_session.add_all(
        [
            ProjectTechnology(technology="Python", project_id=third_id),
            ProjectHighlight(highlight="FastAPI backend", project_id=third_id),
        ]
    )
    db_session.commit()
    db_session.expunge_all()

    fetched = repo.find_by_id(third_id)
    assert fetched is not None
    assert "technologies" not in inspect(fetched).unloaded
    assert "highlights" not in inspect(fetched).unloaded
    assert [t.technology for t in fetched.technologies] == ["Python"]
    assert [h.highlight for h in fetched.highlights] == ["FastAPI backend"]

    db_session.expunge_all()
    ordered = repo.find_all_ordered()
    assert [p.code_name for p in ordered] == [
        "third-project",
        "first-project",
        "second-project",
    ]
    for project in ordered:
        assert "technologies" not in inspect(project).unloaded
        assert "highlights" not in inspect(project).unloaded

    db_session.expunge_all()
    featured = repo.find_featured()
    assert [p.code_name for p in featured] == [
        "third-project",
        "second-project",
    ]
    for project in featured:
        assert "technologies" not in inspect(project).unloaded
        assert "highlights" not in inspect(project).unloaded


def test_skill_category_repository_ordering_and_eager_loading(
    db_session: Session,
):
    repo = SkillCategoryRepository(db_session)
    assert repo.load_options == SKILL_CATEGORY_LOAD_OPTIONS

    cat_b = SkillCategory(name="Backend", display_order=2)
    cat_a = SkillCategory(name="Frontend", display_order=1)

    repo.save(cat_b)
    repo.save(cat_a)
    cat_a_id = cat_a.id

    db_session.add(
        Skill(
            name="React",
            proficiency=90,
            display_order=1,
            category_id=cat_a_id,
        )
    )
    db_session.commit()
    db_session.expunge_all()

    fetched = repo.find_by_id(cat_a_id)
    assert fetched is not None
    assert "skills" not in inspect(fetched).unloaded
    assert [s.name for s in fetched.skills] == ["React"]

    db_session.expunge_all()
    ordered = repo.find_all_ordered()
    assert [c.name for c in ordered] == ["Frontend", "Backend"]
    for category in ordered:
        assert "skills" not in inspect(category).unloaded
