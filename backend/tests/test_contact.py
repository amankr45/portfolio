"""
Contact API Tests.
"""

from tests.factories.contact_factory import (
    contact_factory,
)


class TestCreateContact:
    """
    Tests for creating contacts.
    """

    def test_create_contact(
        self,
        client,
    ):
        payload = contact_factory()

        response = client.post(
            "/contacts",
            json=payload,
        )

        assert response.status_code == 201

        data = response.json()

        assert data["name"] == payload["name"]
        assert data["email"] == payload["email"]
        assert data["subject"] == payload["subject"]
        assert data["message"] == payload["message"]

    def test_duplicate_contact(
        self,
        client,
    ):
        payload = contact_factory(
            email="duplicate@example.com",
        )

        first = client.post(
            "/contacts",
            json=payload,
        )

        assert first.status_code == 201

        second_payload = contact_factory(
            email="duplicate@example.com",
            subject="Follow-up message",
            message="Sending a second inquiry from the same email.",
        )

        second = client.post(
            "/contacts",
            json=second_payload,
        )

        assert second.status_code == 201

        first_data = first.json()
        second_data = second.json()

        assert first_data["id"] != second_data["id"]
        assert first_data["email"] == second_data["email"] == "duplicate@example.com"
        assert second_data["subject"] == second_payload["subject"]

    def test_create_contact_validation_errors(
        self,
        client,
    ):
        payload = {
            "name": "A",
            "email": "not-an-email",
            "subject": "Hi",
            "message": "Hi Aman",
        }

        response = client.post(
            "/contacts",
            json=payload,
        )

        assert response.status_code == 422

        data = response.json()
        assert data["error"] == "Request validation failed"
        assert isinstance(data["details"], list)
        assert len(data["details"]) >= 4

        invalid_fields = {
            detail["loc"][-1]
            for detail in data["details"]
            if detail.get("loc")
        }
        assert {"name", "email", "subject", "message"}.issubset(
            invalid_fields
        )


class TestGetContact:
    """
    Tests for retrieving contacts.
    """

    def test_get_contacts(
        self,
        client,
    ):
        response = client.get(
            "/contacts",
        )

        assert response.status_code == 200

        assert isinstance(
            response.json(),
            list,
        )

    def test_get_invalid_contact(
        self,
        client,
    ):
        response = client.get(
            "/contacts/9999",
        )

        assert response.status_code == 404


class TestContactConstraintsAndValidation:
    """
    Tests for contact constraints endpoint and 422 field_errors normalization.
    """

    def test_get_contact_constraints(
        self,
        client,
    ):
        response = client.get(
            "/contacts/constraints",
        )

        assert response.status_code == 200
        assert response.json() == {
            "name": {"min_length": 2, "max_length": 100},
            "email": {"min_length": None, "max_length": None},
            "subject": {"min_length": 5, "max_length": 255},
            "message": {"min_length": 10, "max_length": 2000},
        }

    def test_create_contact_validation_returns_field_errors(
        self,
        client,
    ):
        response = client.post(
            "/contacts",
            json={
                "name": "A",
                "email": "not-an-email",
                "subject": "Hi",
                "message": "Too short",
            },
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"] == "Request validation failed"
        assert isinstance(body["details"], list)
        assert len(body["details"]) == 4
        assert body["field_errors"] == {
            "name": "Must be at least 2 characters.",
            "email": "Please enter a valid email address.",
            "subject": "Must be at least 5 characters.",
            "message": "Must be at least 10 characters.",
        }

    def test_create_contact_missing_and_too_long_fields(
        self,
        client,
    ):
        response = client.post(
            "/contacts",
            json={
                "name": "A" * 101,
                "email": "valid@example.com",
            },
        )

        assert response.status_code == 422
        body = response.json()
        assert body["error"] == "Request validation failed"
        assert isinstance(body["details"], list)
        assert body["field_errors"]["name"] == "Must be at most 100 characters."
        assert body["field_errors"]["subject"] == "This field is required."
        assert body["field_errors"]["message"] == "This field is required."


class TestContactFiltersBulkAndExport:
    """
    Tests for status filtering, summary counts, bulk triage, CSV export, and auth.
    """

    def _seed_contacts(self, db_session):
        from datetime import datetime, timedelta, timezone
        from app.constants.contact import ContactStatus
        from app.models.contact import Contact

        base_time = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
        rows = [
            Contact(
                name="Sarah Jenkins",
                email="sarah@acme.io",
                subject="Enterprise Consulting Inquiry",
                message="Line 1\nLine 2 with \"quotes\" and, commas.",
                status=ContactStatus.UNREAD.value,
                created_at=base_time + timedelta(minutes=3),
            ),
            Contact(
                name="Marcus Vance",
                email="marcus@summit.org",
                subject="Speaking Invitation: Q1 Tech Summit",
                message="Would you be available to keynote?",
                status=ContactStatus.UNREAD.value,
                created_at=base_time + timedelta(minutes=2),
            ),
            Contact(
                name="Elena Rostova",
                email="elena@rustcli.dev",
                subject="Open Source Collaboration",
                message="Interested in collaborating on the CLI.",
                status=ContactStatus.READ.value,
                created_at=base_time + timedelta(minutes=1),
            ),
            Contact(
                name="David Chen",
                email="david@advisory.co",
                subject="Fractional CTO Advisory",
                message="Archived discussion thread.",
                status=ContactStatus.ARCHIVED.value,
                created_at=base_time,
            ),
        ]
        db_session.add_all(rows)
        db_session.flush()
        return rows

    def test_status_filter_and_summary(self, client, db_session):
        self._seed_contacts(db_session)

        summary = client.get("/contacts/summary")
        assert summary.status_code == 200
        assert summary.json() == {
            "total": 4,
            "unread": 2,
            "read": 1,
            "archived": 1,
        }

        all_resp = client.get("/contacts")
        assert all_resp.status_code == 200
        assert len(all_resp.json()) == 4
        assert all_resp.json()[0]["name"] == "Sarah Jenkins"

        unread_resp = client.get("/contacts", params={"status": "unread"})
        assert unread_resp.status_code == 200
        assert [c["name"] for c in unread_resp.json()] == [
            "Sarah Jenkins",
            "Marcus Vance",
        ]

        read_resp = client.get("/contacts", params={"status": "read"})
        assert read_resp.status_code == 200
        assert [c["name"] for c in read_resp.json()] == ["Elena Rostova"]

        archived_resp = client.get("/contacts", params={"status": "archived"})
        assert archived_resp.status_code == 200
        assert [c["name"] for c in archived_resp.json()] == ["David Chen"]

        invalid_resp = client.get("/contacts", params={"status": "invalid"})
        assert invalid_resp.status_code == 422

    def test_bulk_status_update_and_validation(self, client, db_session):
        rows = self._seed_contacts(db_session)
        unread_ids = [rows[0].id, rows[1].id]

        resp = client.post(
            "/contacts/bulk-status",
            json={"contact_ids": unread_ids, "status": "read"},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["affected_count"] == 2
        assert body["summary"] == {
            "total": 4,
            "unread": 0,
            "read": 3,
            "archived": 1,
        }

        # Empty list rejected
        empty_resp = client.post(
            "/contacts/bulk-status",
            json={"contact_ids": [], "status": "archived"},
        )
        assert empty_resp.status_code == 422

        # >100 IDs rejected
        too_many_resp = client.post(
            "/contacts/bulk-status",
            json={"contact_ids": list(range(1, 102)), "status": "archived"},
        )
        assert too_many_resp.status_code == 422

        # Non-positive ID rejected
        bad_id_resp = client.post(
            "/contacts/bulk-status",
            json={"contact_ids": [0], "status": "archived"},
        )
        assert bad_id_resp.status_code == 422

    def test_bulk_delete_and_validation(self, client, db_session):
        rows = self._seed_contacts(db_session)
        delete_ids = [rows[0].id, rows[3].id, 999999]

        resp = client.post(
            "/contacts/bulk-delete",
            json={"contact_ids": delete_ids},
        )
        assert resp.status_code == 200
        body = resp.json()
        assert body["affected_count"] == 2
        assert body["summary"] == {
            "total": 2,
            "unread": 1,
            "read": 1,
            "archived": 0,
        }

        remaining = client.get("/contacts").json()
        assert {c["id"] for c in remaining} == {rows[1].id, rows[2].id}

        # >100 IDs rejected
        too_many_resp = client.post(
            "/contacts/bulk-delete",
            json={"contact_ids": list(range(1, 102))},
        )
        assert too_many_resp.status_code == 422

    def test_csv_export_filtering_rfc4180_and_formula_neutralization(
        self,
        client,
        db_session,
    ):
        import csv
        import io
        from datetime import datetime, timezone
        from app.constants.contact import ContactStatus
        from app.models.contact import Contact
        from app.services.contact_service import sanitize_csv_cell

        # Unit checks for formula neutralization
        assert sanitize_csv_cell("=SUM(A1:A2)") == "'=SUM(A1:A2)"
        assert sanitize_csv_cell("+cmd|' /C calc'!A0") == "'+cmd|' /C calc'!A0"
        assert sanitize_csv_cell("-2+3") == "'-2+3"
        assert sanitize_csv_cell("@SUM(1+1)") == "'@SUM(1+1)"
        assert sanitize_csv_cell("\t=1+1") == "'\t=1+1"
        assert sanitize_csv_cell("\r=1+1") == "'\r=1+1"
        assert sanitize_csv_cell("  =1+1") == "'  =1+1"
        assert sanitize_csv_cell("Normal text") == "Normal text"

        self._seed_contacts(db_session)
        db_session.add(
            Contact(
                name="=HYPERLINK(\"http://evil\")",
                email="attacker@example.com",
                subject="+1-234 formula subject",
                message="@SUM(A1:A5) payload",
                status=ContactStatus.UNREAD.value,
                created_at=datetime(2026, 12, 26, 10, 0, tzinfo=timezone.utc),
            )
        )
        db_session.flush()

        # Full export
        resp = client.get("/contacts/export")
        assert resp.status_code == 200
        assert resp.headers["content-type"].startswith("text/csv")
        assert "attachment; filename=\"contacts-export-" in resp.headers["content-disposition"]
        assert resp.headers["content-disposition"].endswith(".csv\"")

        reader = list(csv.reader(io.StringIO(resp.text)))
        assert reader[0] == [
            "id",
            "name",
            "email",
            "subject",
            "message",
            "status",
            "created_at",
        ]
        assert len(reader) == 6  # header + 5 contacts

        # First row is newest (formula injection contact)
        formula_row = reader[1]
        assert formula_row[1] == "'=HYPERLINK(\"http://evil\")"
        assert formula_row[3] == "'+1-234 formula subject"
        assert formula_row[4] == "'@SUM(A1:A5) payload"

        # Second row has quotes, commas, and newline preserved via RFC 4180
        sarah_row = reader[2]
        assert sarah_row[1] == "Sarah Jenkins"
        assert sarah_row[4] == 'Line 1\nLine 2 with "quotes" and, commas.'

        # Filtered export by status + q
        filtered_resp = client.get(
            "/contacts/export",
            params={"status": "unread", "q": "Sarah"},
        )
        assert filtered_resp.status_code == 200
        filtered_rows = list(csv.reader(io.StringIO(filtered_resp.text)))
        assert len(filtered_rows) == 2
        assert filtered_rows[1][2] == "sarah@acme.io"

    def test_new_endpoints_require_admin_auth(self, unauthenticated_client):
        assert unauthenticated_client.get("/contacts/summary").status_code == 401
        assert unauthenticated_client.get("/contacts/export").status_code == 401
        assert (
            unauthenticated_client.post(
                "/contacts/bulk-status",
                json={"contact_ids": [1], "status": "read"},
            ).status_code
            == 401
        )
        assert (
            unauthenticated_client.post(
                "/contacts/bulk-delete",
                json={"contact_ids": [1]},
            ).status_code
            == 401
        )