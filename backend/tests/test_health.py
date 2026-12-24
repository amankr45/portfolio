"""
Health Check Tests
"""


def test_root(
    client,
):
    """
    Test root endpoint.
    """

    response = client.get("/")

    assert response.status_code == 200
