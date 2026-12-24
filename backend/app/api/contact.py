"""
Contact API

REST API endpoints for Contact.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.dependencies import get_contact_service

from app.schemas.contact import (
    ContactConstraintsResponse,
    ContactCreate,
    ContactResponse,
    get_contact_constraints,
)

from app.services.contact_service import ContactService

router = APIRouter(
    prefix="/contacts",
    tags=["Contacts"],
)


@router.get(
    "/constraints",
    response_model=ContactConstraintsResponse,
)
def get_constraints():
    """
    Return authoritative validation constraints for contact fields.
    """

    return get_contact_constraints()


@router.post(
    "",
    response_model=ContactResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_contact(
    contact: ContactCreate,
    service: ContactService = Depends(get_contact_service),
):
    """
    Create a new contact.
    """

    return service.save(contact)


@router.get(
    "",
    response_model=list[ContactResponse],
)
def get_all_contacts(
    service: ContactService = Depends(get_contact_service),
):
    """
    Return all contacts.
    """

    return service.find_all()


@router.get(
    "/{contact_id}",
    response_model=ContactResponse,
)
def get_contact_by_id(
    contact_id: int,
    service: ContactService = Depends(get_contact_service),
):
    """
    Return contact by id.
    """

    return service.find_by_id(contact_id)


@router.delete(
    "/{contact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_contact(
    contact_id: int,
    service: ContactService = Depends(get_contact_service),
):
    """
    Delete contact.
    """

    contact = service.find_by_id(contact_id)

    service.delete(contact)