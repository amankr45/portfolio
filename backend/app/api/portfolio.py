"""
Portfolio API

REST API endpoint for complete portfolio.
"""

from fastapi import APIRouter, Depends, Request, Response, status

from app.core.dependencies import get_portfolio_service
from app.core.portfolio_cache import (
    PORTFOLIO_CACHE_CONTROL,
    if_none_match_matches,
    portfolio_cache,
)
from app.schemas.portfolio import PortfolioResponse
from app.services.portfolio_service import PortfolioService

router = APIRouter(
    prefix="/portfolio",
    tags=["Portfolio"],
)


@router.get(
    "",
    response_model=PortfolioResponse,
)
def get_portfolio(
    request: Request,
    service: PortfolioService = Depends(
        get_portfolio_service,
    ),
) -> Response:
    """
    Return complete portfolio with strong ETag revalidation and
    versioned in-process caching.
    """

    entry, cache_version = portfolio_cache.get_snapshot()
    if entry is None:
        portfolio = service.get_portfolio()
        payload_bytes = portfolio.model_dump_json().encode("utf-8")
        entry = portfolio_cache.set(
            payload_bytes,
            expected_version=cache_version,
        )

    headers = {
        "Cache-Control": PORTFOLIO_CACHE_CONTROL,
        "ETag": entry.etag,
    }

    if if_none_match_matches(
        request.headers.getlist("if-none-match"),
        entry.etag,
    ):
        return Response(
            status_code=status.HTTP_304_NOT_MODIFIED,
            headers=headers,
        )

    return Response(
        content=entry.body,
        media_type="application/json",
        headers=headers,
    )