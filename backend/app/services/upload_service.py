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
    UPLOAD_CHUNK_SIZE,
)
from app.schemas.file import (
    FileListResponse,
    FileUploadResponse,
)

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
PDF_HEADER_PATTERN = re.compile(rb"^%PDF-[12]\.\d")
WEBP_CHUNK_TYPES = {
    b"VP8 ",
    b"VP8L",
    b"VP8X",
}


class _EmptyUploadError(Exception):
    """Raised when an uploaded file contains zero bytes."""


class _InvalidFileContentError(Exception):
    """Raised when an uploaded file's bytes do not match its declared type."""


def _find_trimmed_end(
    file_obj,
    file_size: int,
    strip_bytes: bytes,
) -> int:
    """
    Scan backwards from the end of file_obj in bounded chunks and return
    the byte length after stripping trailing bytes in strip_bytes.
    """

    remaining = file_size
    while remaining > 0:
        read_size = min(UPLOAD_CHUNK_SIZE, remaining)
        start = remaining - read_size
        file_obj.seek(start)
        chunk = file_obj.read(read_size)
        stripped = chunk.rstrip(strip_bytes)
        if stripped:
            return start + len(stripped)
        remaining = start
    return 0


def _is_valid_jpeg(file_path: Path, file_size: int) -> bool:
    if file_size < 4:
        return False

    with file_path.open("rb") as file_obj:
        header = file_obj.read(4)
        if len(header) < 4 or not header.startswith(b"\xff\xd8\xff"):
            return False

        if header[3] in (0x00, 0xFF):
            return False

        trimmed_end = _find_trimmed_end(file_obj, file_size, b"\x00")
        if trimmed_end < 4:
            return False

        file_obj.seek(trimmed_end - 2)
        return file_obj.read(2) == b"\xff\xd9"


def _is_valid_png(file_path: Path, file_size: int) -> bool:
    if file_size < len(PNG_SIGNATURE) + 12:
        return False

    with file_path.open("rb") as file_obj:
        if file_obj.read(len(PNG_SIGNATURE)) != PNG_SIGNATURE:
            return False

        offset = len(PNG_SIGNATURE)
        seen_ihdr = False

        while offset + 12 <= file_size:
            chunk_header = file_obj.read(8)
            if len(chunk_header) < 8:
                return False

            chunk_length, chunk_type = struct.unpack(">I4s", chunk_header)
            chunk_crc_end = offset + 8 + chunk_length + 4
            if chunk_crc_end > file_size:
                return False

            crc = zlib.crc32(chunk_type)

            if not seen_ihdr:
                if chunk_type != b"IHDR" or chunk_length != 13:
                    return False

                ihdr_data = file_obj.read(13)
                if len(ihdr_data) != 13:
                    return False

                crc = zlib.crc32(ihdr_data, crc)
                width, height = struct.unpack(">II", ihdr_data[:8])
                if width == 0 or height == 0:
                    return False

                crc_bytes = file_obj.read(4)
                if len(crc_bytes) != 4:
                    return False

                expected_crc = struct.unpack(">I", crc_bytes)[0]
                if (crc & 0xFFFFFFFF) != expected_crc:
                    return False

                seen_ihdr = True
            else:
                remaining = chunk_length
                while remaining > 0:
                    data_chunk = file_obj.read(min(UPLOAD_CHUNK_SIZE, remaining))
                    if not data_chunk:
                        return False
                    crc = zlib.crc32(data_chunk, crc)
                    remaining -= len(data_chunk)

                crc_bytes = file_obj.read(4)
                if len(crc_bytes) != 4:
                    return False

                expected_crc = struct.unpack(">I", crc_bytes)[0]
                if (crc & 0xFFFFFFFF) != expected_crc:
                    return False

                if chunk_type == b"IEND":
                    return chunk_length == 0 and chunk_crc_end == file_size

            offset = chunk_crc_end

    return False


def _is_valid_webp(file_path: Path, file_size: int) -> bool:
    if file_size < 20:
        return False

    with file_path.open("rb") as file_obj:
        header = file_obj.read(20)

    if len(header) < 20:
        return False

    if header[0:4] != b"RIFF" or header[8:12] != b"WEBP":
        return False

    riff_size = struct.unpack("<I", header[4:8])[0]
    if riff_size < 12:
        return False

    payload_size = file_size - 8
    if payload_size not in (riff_size, riff_size + (riff_size % 2)):
        return False

    chunk_type = header[12:16]
    if chunk_type not in WEBP_CHUNK_TYPES:
        return False

    chunk_size = struct.unpack("<I", header[16:20])[0]
    return chunk_size > 0 and 20 + chunk_size <= file_size


def _is_valid_pdf(file_path: Path, file_size: int) -> bool:
    if file_size < 13:
        return False

    with file_path.open("rb") as file_obj:
        header = file_obj.read(16)
        if not PDF_HEADER_PATTERN.match(header):
            return False

        trimmed_end = _find_trimmed_end(file_obj, file_size, b" \t\r\n\x00")
        if trimmed_end < 5:
            return False

        file_obj.seek(trimmed_end - 5)
        return file_obj.read(5) == b"%%EOF"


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
        if (
            content_type not in ALLOWED_CONTENT_TYPES
            or content_type != expected_content_type
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Unsupported or mismatched file type.",
            )

        if file.size is not None and file.size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum file size is 10 MB.",
            )

        if file.size is not None and file.size == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            )

        validator = CONTENT_VALIDATORS[expected_content_type]

        def _validate_streamed_file(temp_path: Path, total_bytes: int) -> None:
            if total_bytes == 0:
                raise _EmptyUploadError()
            if not validator(temp_path, total_bytes):
                raise _InvalidFileContentError()

        try:
            file_path, file_size = save_file(
                file=file,
                folder=folder,
                max_size=MAX_FILE_SIZE,
                validator=_validate_streamed_file,
            )
        except FileSizeLimitExceededError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Maximum file size is 10 MB.",
            ) from exc
        except _EmptyUploadError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Uploaded file is empty.",
            ) from exc
        except _InvalidFileContentError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content does not match the declared file type.",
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
        limit: int = 24,
        offset: int = 0,
    ) -> FileListResponse:
        """
        List uploaded files in storage with pagination.
        """

        return FileListResponse(
            **list_stored_files(
                folder=folder,
                limit=limit,
                offset=offset,
            )
        )