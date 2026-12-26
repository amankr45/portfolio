"""
File Schemas

Pydantic schemas for file upload.
"""

from pydantic import BaseModel, ConfigDict


class FileUploadResponse(BaseModel):
    """
    Response returned after a successful file upload.
    """

    model_config = ConfigDict(
        from_attributes=True,
    )

    filename: str

    file_path: str

    file_url: str

    content_type: str

    file_size: int


class FileListItem(FileUploadResponse):
    """
    Metadata for an uploaded file returned in paginated listings.
    """

    folder: str


class FileListResponse(BaseModel):
    """
    Paginated response returned by GET /upload.
    """

    items: list[FileListItem]

    total: int

    limit: int

    offset: int

    has_more: bool