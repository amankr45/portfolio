"""
Upload Service

Business logic for file uploads.
"""

from pathlib import Path
import re
import struct
import zlib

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
    EXTENSION_CONTENT_TYPES,
    MAX_FILE_SIZE,
)
from app.schemas.file import (
    FileUploadResponse,
)

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
PDF_HEADER_PATTERN = re.compile(rb"^%PDF-[12]\.\d")
WEBP_CHUNK_TYPES = {
    b"VP8 ",
    b"VP8L",
    b"VP8X",
}


def _is_valid_jpeg(contents: bytes) -> bool:
    if len(contents) < 4:
        return False

    if not contents.startswith(b"\xff\xd8\xff"):
        return False

    if contents[3] in (0x00, 0xFF):
        return False

    trimmed = contents.rstrip(b"\x00")
    return len(trimmed) >= 4 and trimmed.endswith(b"\xff\xd9")


def _is_valid_png(contents: bytes) -> bool:
    if not contents.startswith(PNG_SIGNATURE):
        return False

    offset = len(PNG_SIGNATURE)
    total_length = len(contents)
    seen_ihdr = False

    while offset + 12 <= total_length:
        chunk_length = struct.unpack(
            ">I",
            contents[offset : offset + 4],
        )[0]
        chunk_type = contents[offset + 4 : offset + 8]
        chunk_data_start = offset + 8
        chunk_data_end = chunk_data_start + chunk_length
        chunk_crc_end = chunk_data_end + 4

        if chunk_crc_end > total_length:
            return False

        expected_crc = struct.unpack(
            ">I",
            contents[chunk_data_end:chunk_crc_end],
        )[0]
        actual_crc = (
            zlib.crc32(
                contents[offset + 4 : chunk_data_end],
            )
            & 0xFFFFFFFF
        )
        if actual_crc != expected_crc:
            return False

        if not seen_ihdr:
            if chunk_type != b"IHDR" or chunk_length != 13:
                return False
            width, height = struct.unpack(
                ">II",
                contents[chunk_data_start : chunk_data_start + 8],
            )
            if width == 0 or height == 0:
                return False
            seen_ihdr = True
        elif chunk_type == b"IEND":
            return chunk_length == 0 and chunk_crc_end == total_length

        offset = chunk_crc_end

    return False


def _is_valid_webp(contents: bytes) -> bool:
    if len(contents) < 20:
        return False

    if contents[0:4] != b"RIFF" or contents[8:12] != b"WEBP":
        return False

    riff_size = struct.unpack("<I", contents[4:8])[0]
    if riff_size < 12:
        return False

    payload_size = len(contents) - 8
    if payload_size not in (riff_size, riff_size + (riff_size % 2)):
        return False

    chunk_type = contents[12:16]
    if chunk_type not in WEBP_CHUNK_TYPES:
        return False

    chunk_size = struct.unpack("<I", contents[16:20])[0]
    return chunk_size > 0 and 20 + chunk_size <= len(contents)


def _is_valid_pdf(contents: bytes) -> bool:
    if not PDF_HEADER_PATTERN.match(contents):
        return False

    trimmed = contents.rstrip(b" \t\r\n\x00")
    return trimmed.endswith(b"%%EOF")


CONTENT_VALIDATORS = {
    "image/jpeg": _is_valid_jpeg,
    "image/png": _is_valid_png,
    "image/webp": _is_valid_webp,
    "application/pdf": _is_valid_pdf,
}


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
            file.filename or ""
        ).suffix.lower()

        expected_content_type = EXTENSION_CONTENT_TYPES.get(
            extension
        )
        if expected_content_type is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only JPG, JPEG, PNG, WEBP and PDF files are allowed.",
            )

        content_type = (
            (file.content_type or "")
            .split(";")[0]
            .strip()
            .lower()
        )
        if content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported file type.",
            )

        if content_type != expected_content_type:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported or mismatched file type.",
            )

        validator = CONTENT_VALIDATORS[expected_content_type]

        def _validate_temp_file(
            temp_path: Path,
            total_bytes: int,
        ) -> None:
            if total_bytes == 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Uploaded file is empty.",
                )

            if not validator(temp_path.read_bytes()):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="File content does not match the declared file type.",
                )

        try:
            file_path, file_size = save_file(
                file=file,
                folder=folder,
                max_size=MAX_FILE_SIZE,
                validator=_validate_temp_file,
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
            content_type=expected_content_type,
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