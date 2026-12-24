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
