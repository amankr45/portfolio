"""
Upload Service

Business logic for file uploads.
"""

from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.constants.upload_folder import (
    UploadFolder,
)
from app.core.file_storage import (
    FileSizeLimitExceededError,
    delete_file,
    list_files as list_stored_files,
    save_file,
)
from app.core.upload_config import (
    ALLOWED_CONTENT_TYPES,
    ALLOWED_EXTENSIONS,
    MAX_FILE_SIZE,
)
from app.schemas.file import (
    FileUploadResponse,
)


class UploadService:
    """
    Service for uploading files.
    """

    def upload(
        self,
        file: UploadFile,
        folder: UploadFolder,
    ) -> FileUploadResponse:
        """
        Upload a file.
        """

        extension = Path(
            file.filename
        ).suffix.lower()

        if extension not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only JPG, JPEG, PNG, WEBP and PDF files are allowed.",
            )

        if file.content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type.",
            )

        try:
            file_path, file_size = save_file(
                file=file,
                folder=folder,
                max_size=MAX_FILE_SIZE,
            )
        except FileSizeLimitExceededError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum file size is 10 MB.",
            ) from exc

        filename = Path(file_path).name

        return FileUploadResponse(
            filename=filename,
            file_path=file_path,
            file_url=f"/{file_path}",
            content_type=file.content_type,
            file_size=file_size,
        )


    def delete(
        self,
        file_path: str,
    ) -> None:
        """
        Delete an uploaded file.
        """

        try:
            deleted = delete_file(file_path)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file path.",
            ) from exc

        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="File not found.",
            )

    def list_files(
        self,
        folder: UploadFolder | None = None,
    ) -> list[dict]:
        """
        List uploaded files in storage.
        """

        return list_stored_files(folder=folder)