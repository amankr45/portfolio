"""
Contact Service

Business logic for Contact.
"""

from app.constants.contact import ContactStatus
from app.models.contact import Contact
from app.repositories.contact_repository import ContactRepository
from app.schemas.contact import (
    ContactCreate,
    ContactListResponse,
    ContactSummaryResponse,
)

from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)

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
        summary = self.repository.get_summary()
        return ContactSummaryResponse(**summary)

    def find_all(
        self,
        limit: int = 50,
        offset: int = 0,
        status: ContactStatus | str | None = None,
    ) -> ContactListResponse:
        status_value = (
            status.value
            if isinstance(status, ContactStatus)
            else status
        )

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