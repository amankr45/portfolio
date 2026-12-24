"""
Portfolio API Tests.
"""

from app.models.social_link import SocialLink
from tests.factories.certificate_factory import certificate_factory
from tests.factories.education_factory import education_factory
from tests.factories.experience_factory import experience_factory
from tests.factories.personal_info_factory import personal_info_factory
from tests.factories.social_link_factory import social_link_factory


class TestGetPortfolio:
    """
    Tests for retrieving the aggregated portfolio payload.
    """

    def test_get_portfolio_empty_background_defaults(
        self,
        client,
    ):
        assert (
            client.post("/personal-info", json=personal_info_factory()).status_code
            == 201
        )

        response = client.get("/portfolio")

        assert response.status_code == 200
        data = response.json()

        assert data["personal_info"] is not None
        assert data["projects"] == []
        assert data["skills"] == []
        assert data["achievements"] == []
        assert data["experiences"] == []
        assert data["educations"] == []
        assert data["certificates"] == []
        assert data["social_links"] == []

    def test_get_portfolio_includes_background_and_social_links(
        self,
        client,
    ):
        assert (
            client.post("/personal-info", json=personal_info_factory()).status_code
            == 201
        )

        exp_second = experience_factory(
            company_name="Beta Labs",
            position="Software Intern",
            display_order=2,
        )
        exp_first = experience_factory(
            company_name="Acme Corp",
            position="Backend Engineer",
            display_order=1,
        )
        edu_payload = education_factory(
            institution_name="Tech University",
            degree="B.Tech",
            display_order=1,
        )
        cert_payload = certificate_factory(
            title="FastAPI Mastery",
            issuer="Test Academy",
            display_order=1,
        )
        social_payload = social_link_factory(
            platform="GitHub",
            url="https://github.com/amankr45",
            display_order=1,
        )

        assert client.post("/experiences", json=exp_second).status_code == 201
        assert client.post("/experiences", json=exp_first).status_code == 201
        assert client.post("/educations", json=edu_payload).status_code == 201
        assert client.post("/certificates", json=cert_payload).status_code == 201
        assert client.post("/social-links", json=social_payload).status_code == 201

        response = client.get("/portfolio")

        assert response.status_code == 200
        data = response.json()

        assert [e["company_name"] for e in data["experiences"]] == [
            "Acme Corp",
            "Beta Labs",
        ]
        assert data["experiences"][0]["position"] == "Backend Engineer"

        assert len(data["educations"]) == 1
        assert data["educations"][0]["institution_name"] == "Tech University"
        assert data["educations"][0]["degree"] == "B.Tech"

        assert len(data["certificates"]) == 1
        assert data["certificates"][0]["title"] == "FastAPI Mastery"
        assert data["certificates"][0]["issuer"] == "Test Academy"

        assert len(data["social_links"]) == 1
        assert data["social_links"][0]["platform"] == "GitHub"
        assert data["social_links"][0]["url"] == "https://github.com/amankr45"

    def test_get_portfolio_serializes_seeded_mailto_social_link(
        self,
        client,
        db_session,
    ):
        assert (
            client.post("/personal-info", json=personal_info_factory()).status_code
            == 201
        )

        db_session.add(
            SocialLink(
                platform="Email",
                url="mailto:amankrpes@gmail.com",
                icon="mail",
                username="amankrpes@gmail.com",
                featured=True,
                display_order=1,
            )
        )
        db_session.commit()

        response = client.get("/portfolio")

        assert response.status_code == 200
        data = response.json()
        assert len(data["social_links"]) == 1
        assert data["social_links"][0]["url"] == "mailto:amankrpes@gmail.com"
