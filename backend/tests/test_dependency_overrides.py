"""
Centralized Service Dependency Override Tests.
"""

import pytest

from app.core.dependencies import (
    get_achievement_service,
    get_certificate_service,
    get_education_service,
    get_experience_service,
    get_social_link_service,
)
from app.main import app


class _StubListService:
    """
    Minimal service stub that records calls to find_all.
    """

    def __init__(self) -> None:
        self.called = False

    def find_all(self) -> list:
        self.called = True
        return []


@pytest.mark.parametrize(
    ("dependency", "path"),
    [
        (get_achievement_service, "/achievements"),
        (get_certificate_service, "/certificates"),
        (get_education_service, "/educations"),
        (get_experience_service, "/experiences"),
        (get_social_link_service, "/social-links"),
    ],
)
def test_router_uses_centralized_dependency_override(
    client,
    dependency,
    path,
):
    stub_service = _StubListService()
    app.dependency_overrides[dependency] = lambda: stub_service

    try:
        response = client.get(path)
    finally:
        app.dependency_overrides.pop(dependency, None)

    assert response.status_code == 200
    assert response.json() == []
    assert stub_service.called is True
