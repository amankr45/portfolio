"""
Portfolio API

REST API endpoint for complete portfolio.
"""

from fastapi import APIRouter, Depends

from app.core.dependencies import get_portfolio_service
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
    service: PortfolioService = Depends(
        get_portfolio_service,
    ),
):
    """
    Return complete portfolio.
    """

    return service.get_portfolio()
