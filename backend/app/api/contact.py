"""
Contact API

REST API endpoints for Contact.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from app.constants.contact import ContactStatus
from app.core.dependencies import get_contact_service
from app.core.security import require_admin

from app.schemas.contact import (
    ContactBulkActionResponse,
    ContactBulkDeleteRequest,
    ContactBulkStatusRequest,
    ContactConstraintsResponse,
    ContactCreate,
    ContactListResponse,
    ContactResponse,
    ContactSummaryResponse,
    ContactUpdate,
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
    "/summary",
    response_model=ContactSummaryResponse,
    dependencies=[Depends(require_admin)],
)
def get_contact_summary(
    service: ContactService = Depends(get_contact_service),
):
    """
    Return total, unread, read, and archived contact counts.
    """

    return service.get_summary()


@router.get(
    "/export",
    dependencies=[Depends(require_admin)],
)
def export_contacts_csv(
    status_filter: ContactStatus | None = Query(default=None, alias="status"),
    q: str | None = Query(default=None),
    service: ContactService = Depends(get_contact_service),
):
    """
    Stream matching contacts as a UTF-8 RFC 4180 CSV download.
    """

    date_stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    filename = f"contacts-export-{date_stamp}.csv"

    return StreamingResponse(
        service.stream_csv_export(status=status_filter, q=q),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
        },
    )


@router.post(
    "/bulk-status",
    response_model=ContactBulkActionResponse,
    dependencies=[Depends(require_admin)],
)
def bulk_update_contact_status(
    payload: ContactBulkStatusRequest,
    service: ContactService = Depends(get_contact_service),
):
    """
    Update status for up to 100 contacts in a single transaction.
    """

    return service.bulk_update_status(
        contact_ids=payload.contact_ids,
        status=payload.status,
    )


@router.post(
    "/bulk-delete",
    response_model=ContactBulkActionResponse,
    dependencies=[Depends(require_admin)],
)
def bulk_delete_contacts(
    payload: ContactBulkDeleteRequest,
    service: ContactService = Depends(get_contact_service),
):
    """
    Delete up to 100 contacts in a single transaction.
    """

    return service.bulk_delete(
        contact_ids=payload.contact_ids,
    )


@router.get(
    "",
    response_model=ContactListResponse,
    dependencies=[Depends(require_admin)],
)
def get_all_contacts(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    status_filter: ContactStatus | None = Query(default=None, alias="status"),
    service: ContactService = Depends(get_contact_service),
):
    """
    Return a paginated list of contacts ordered by newest first.
    """

    return service.find_all(
        limit=limit,
        offset=offset,
        status=status_filter,
    )


@router.get(
    "/{contact_id}",
    response_model=ContactResponse,
    dependencies=[Depends(require_admin)],
)
def get_contact_by_id(
    contact_id: int,
    service: ContactService = Depends(get_contact_service),
):
    """
    Return contact by id.
    """

    return service.find_by_id(contact_id)


@router.patch(
    "/{contact_id}",
    response_model=ContactResponse,
    dependencies=[Depends(require_admin)],
)
def update_contact(
    contact_id: int,
    data: ContactUpdate,
    service: ContactService = Depends(get_contact_service),
):
    """
    Update contact status or details.
    """

    contact = service.find_by_id(contact_id)
    updates = data.model_dump(exclude_unset=True)

    for field, value in updates.items():
        if value is not None:
            if field == "status":
                setattr(contact, field, value.value if hasattr(value, "value") else str(value))
            else:
                setattr(contact, field, value)

    return service.update(contact)


@router.delete(
    "/{contact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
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