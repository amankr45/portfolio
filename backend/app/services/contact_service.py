"""
Contact Service

Business logic for Contact.
"""

from collections.abc import Iterator
import csv
import io

from app.constants.contact import ContactStatus
from app.models.contact import Contact
from app.repositories.contact_repository import ContactRepository
from app.schemas.contact import (
    ContactBulkActionResponse,
    ContactCreate,
    ContactListResponse,
    ContactSummaryResponse,
)

from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)

CSV_EXPORT_HEADERS = (
    "id",
    "name",
    "email",
    "subject",
    "message",
    "status",
    "created_at",
)

_FORMULA_PREFIX_CHARS = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: object) -> str:
    """
    Convert a text cell to string and neutralize spreadsheet formula injection.
    """

    if value is None:
        return ""

    text = str(value)
    if not text:
        return ""

    if text[0] in _FORMULA_PREFIX_CHARS:
        return f"'{text}"

    stripped = text.lstrip(" ")
    if stripped and stripped[0] in _FORMULA_PREFIX_CHARS:
        return f"'{text}"

    return text


def _normalize_status(status: ContactStatus | str | None) -> str | None:
    if status is None:
        return None
    return status.value if isinstance(status, ContactStatus) else str(status)


class ContactService:
    """
    Service for Contact.
    """

    def __init__(
        self,
        repository: ContactRepository,
    ):
        self.repository = repository

    def save(
        self,
        contact: ContactCreate,
    ) -> Contact:
        """
        Save a new contact.
        """

        db_contact = Contact(
            name=contact.name,
            email=contact.email,
            subject=contact.subject,
            message=contact.message,
        )

        return self.repository.save(db_contact)

    def get_contact(
        self,
    ) -> Contact | None:
        """
        Return portfolio contact.
        """

        return self.repository.get_contact()

    def find_by_id(
        self,
        contact_id: int,
    ) -> Contact:
        """
        Find contact by id.
        """

        contact = self.repository.find_by_id(contact_id)

        if contact is None:
            raise ResourceNotFoundException(
                "Contact not found."
            )

        return contact

    def get_summary(
        self,
    ) -> ContactSummaryResponse:
        """
        Return status breakdown counts for the contact inbox.
        """

        return ContactSummaryResponse(**self.repository.get_summary())

    def find_all(
        self,
        limit: int = 50,
        offset: int = 0,
        status: ContactStatus | str | None = None,
    ) -> ContactListResponse:
        """
        Return a paginated list of contacts optionally filtered by status.
        """

        status_value = _normalize_status(status)

        items = self.repository.find_paginated(
            limit=limit,
            offset=offset,
            status=status_value,
        )
        total = self.repository.count_by_status(status_value)
        unread = (
            total
            if status_value == ContactStatus.UNREAD.value
            else self.repository.count_by_status(ContactStatus.UNREAD.value)
        )

        return ContactListResponse(
            items=items,
            total=total,
            unread=unread,
            limit=limit,
            offset=offset,
            has_more=(offset + len(items)) < total,
        )

    def bulk_update_status(
        self,
        contact_ids: list[int],
        status: ContactStatus,
    ) -> ContactBulkActionResponse:
        """
        Update status for multiple contacts and return affected count plus fresh summary.
        """

        unique_ids = list(dict.fromkeys(contact_ids))
        affected = self.repository.bulk_update_status(
            contact_ids=unique_ids,
            status=_normalize_status(status) or ContactStatus.UNREAD.value,
        )
        return ContactBulkActionResponse(
            affected_count=affected,
            summary=self.get_summary(),
        )

    def bulk_delete(
        self,
        contact_ids: list[int],
    ) -> ContactBulkActionResponse:
        """
        Delete multiple contacts and return affected count plus fresh summary.
        """

        unique_ids = list(dict.fromkeys(contact_ids))
        affected = self.repository.bulk_delete(contact_ids=unique_ids)
        return ContactBulkActionResponse(
            affected_count=affected,
            summary=self.get_summary(),
        )

    def stream_csv_export(
        self,
        status: ContactStatus | str | None = None,
        q: str | None = None,
    ) -> Iterator[bytes]:
        """
        Stream UTF-8 RFC 4180 CSV rows for all matching contacts.
        """

        buffer = io.StringIO()
        writer = csv.writer(buffer, lineterminator="\r\n")

        writer.writerow(CSV_EXPORT_HEADERS)
        yield buffer.getvalue().encode("utf-8")
        buffer.seek(0)
        buffer.truncate(0)

        for contact in self.repository.iter_for_export(
            status=_normalize_status(status),
            q=q,
        ):
            created_at = (
                contact.created_at.isoformat()
                if contact.created_at is not None
                else ""
            )
            writer.writerow(
                [
                    contact.id,
                    sanitize_csv_cell(contact.name),
                    sanitize_csv_cell(contact.email),
                    sanitize_csv_cell(contact.subject),
                    sanitize_csv_cell(contact.message),
                    sanitize_csv_cell(contact.status),
                    created_at,
                ]
            )
            yield buffer.getvalue().encode("utf-8")
            buffer.seek(0)
            buffer.truncate(0)

    def update(
        self,
        contact: Contact,
    ) -> Contact:
        return self.repository.update(contact)

    def delete(
        self,
        contact: Contact,
    ) -> None:
        self.repository.delete(contact)