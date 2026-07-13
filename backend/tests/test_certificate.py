"""
Certificate API Tests.
"""

from tests.factories.certificate_factory import (
    certificate_factory,
)


class TestCreateCertificate:
    """
    Tests for creating certificates.
    """

    def test_create_certificate(
        self,
        client,
    ):
        payload = certificate_factory()

        response = client.post(
            "/certificates",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["title"] == payload["title"]
        assert data["issuer"] == payload["issuer"]

    def test_duplicate_certificate(
        self,
        client,
    ):
        payload = certificate_factory()

        first = client.post(
            "/certificates",
            json=payload,
        )

        assert first.status_code == 201

        second = client.post(
            "/certificates",
            json=payload,
        )

        assert second.status_code == 409


class TestGetCertificate:
    """
    Tests for retrieving certificates.
    """

    def test_get_certificates(
        self,
        client,
    ):
        response = client.get(
            "/certificates",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_certificate_by_id(
        self,
        client,
    ):
        created = client.post(
            "/certificates",
            json=certificate_factory(
                title="Oracle Java",
            ),
        )

        certificate_id = created.json()["id"]

        response = client.get(
            f"/certificates/{certificate_id}",
        )

        assert response.status_code == 200

        assert response.json()["id"] == certificate_id

    def test_get_featured_certificates(
        self,
        client,
    ):
        client.post(
            "/certificates",
            json=certificate_factory(
                title="Docker Professional",
            ),
        )

        response = client.get(
            "/certificates/featured",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )


class TestDeleteCertificate:
    """
    Tests for deleting certificates.
    """

    def test_delete_certificate(
        self,
        client,
    ):
        created = client.post(
            "/certificates",
            json=certificate_factory(
                title="Delete Certificate",
            ),
        )

        certificate_id = created.json()["id"]

        response = client.delete(
            f"/certificates/{certificate_id}",
        )

        assert response.status_code == 204

    def test_delete_invalid_certificate(
        self,
        client,
    ):
        response = client.delete(
            "/certificates/9999",
        )

        assert response.status_code == 404


