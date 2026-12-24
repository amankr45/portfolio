"""
Upload API

REST API endpoints for file uploads.
"""

from fastapi import (
    APIRouter,
    Depends,
    File,
    Query,
    UploadFile,
    status,
)

from app.constants.upload_folder import (
    UploadFolder,
)
from app.core.security import require_admin
from app.schemas.file import (
    FileUploadResponse,
)
from app.services.upload_service import (
    UploadService,
)

router = APIRouter(
    prefix="/upload",
    tags=["Upload"],
)


def get_upload_service() -> UploadService:
    """
    Return UploadService instance.
    """

    return UploadService()


@router.get(
    "",
    dependencies=[Depends(require_admin)],
)
def list_uploaded_files(
    folder: UploadFolder | None = Query(
        default=None,
        description="Optional upload folder filter.",
    ),
    service: UploadService = Depends(
        get_upload_service,
    ),
):
    """
    List uploaded files.
    """

    return service.list_files(folder=folder)


@router.post(
    "",
    response_model=FileUploadResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def upload_file(
    folder: UploadFolder,
    file: UploadFile = File(...),
    service: UploadService = Depends(
        get_upload_service,
    ),
):
    """
    Upload an image or PDF.
    """

    return service.upload(
        file=file,
        folder=folder,
    )


@router.delete(
    "",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_uploaded_file(
    file_path: str = Query(
        ...,
        description="Relative file path returned during upload.",
    ),
    service: UploadService = Depends(
        get_upload_service,
    ),
):
    """
    Delete an uploaded file.
    """

    service.delete(file_path)