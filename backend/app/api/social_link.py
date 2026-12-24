"""
Social Link API

REST API endpoints for Social Link.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import require_admin
from app.db.session import get_db
from app.repositories.social_link_repository import (
    SocialLinkRepository,
)
from app.schemas.social_link import (
    SocialLinkCreate,
    SocialLinkResponse,
    SocialLinkUpdate,
)
from app.services.social_link_service import (
    SocialLinkService,
)

router = APIRouter(
    prefix="/social-links",
    tags=["Social Links"],
)


def get_service(
    db: Session = Depends(get_db),
) -> SocialLinkService:
    """
    Return SocialLinkService instance.
    """

    repository = SocialLinkRepository(db)

    return SocialLinkService(repository)


@router.post(
    "",
    response_model=SocialLinkResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_social_link(
    data: SocialLinkCreate,
    service: SocialLinkService = Depends(get_service),
):
    """
    Create a new social link.
    """

    return service.save(data)


@router.get(
    "",
    response_model=list[SocialLinkResponse],
)
def get_social_links(
    service: SocialLinkService = Depends(get_service),
):
    """
    Return all social links.
    """

    return service.find_all()


@router.get(
    "/featured",
    response_model=list[SocialLinkResponse],
)
def get_featured_social_links(
    service: SocialLinkService = Depends(get_service),
):
    """
    Return featured social links.
    """

    return service.find_featured()


@router.get(
    "/{social_link_id}",
    response_model=SocialLinkResponse,
)
def get_social_link(
    social_link_id: int,
    service: SocialLinkService = Depends(get_service),
):
    """
    Return social link by id.
    """

    return service.find_by_id(
        social_link_id,
    )


@router.patch(
    "/{social_link_id}",
    response_model=SocialLinkResponse,
    dependencies=[Depends(require_admin)],
)
def update_social_link(
    social_link_id: int,
    data: SocialLinkUpdate,
    service: SocialLinkService = Depends(get_service),
):
    """
    Update social link.
    """

    return service.update(
        social_link_id,
        data,
    )


@router.delete(
    "/{social_link_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_social_link(
    social_link_id: int,
    service: SocialLinkService = Depends(get_service),
):
    """
    Delete social link.
    """

    social_link = service.find_by_id(
        social_link_id,
    )

    service.delete(
        social_link,
    )