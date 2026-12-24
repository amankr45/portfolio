"""
Contact Service

Business logic for Contact.
"""

from app.exception.duplicate_resource_exception import (
    DuplicateResourceException,
)
from app.exception.resource_not_found_exception import (
    ResourceNotFoundException,
)
from app.models.contact import Contact
from app.repositories.contact_repository import ContactRepository
from app.schemas.contact import ContactCreate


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

        existing_contact = self.repository.find_by_email(
            contact.email
        )

        if existing_contact:
            raise DuplicateResourceException(
                "Contact with this email already exists."
            )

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
        

    def find_all(
        self,
    ) -> list[Contact]:
        return self.repository.find_all()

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