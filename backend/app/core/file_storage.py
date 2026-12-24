"""
File Storage Utility

Handles saving uploaded files.
"""

from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from app.constants.upload_folder import (
    UploadFolder,
)

from app.core.upload_config import (
    ACHIEVEMENT_DIRECTORY,
    CERTIFICATE_DIRECTORY,
    COMPANY_DIRECTORY,
    EDUCATION_DIRECTORY,
    MAX_FILE_SIZE,
    PROFILE_DIRECTORY,
    PROJECT_DIRECTORY,
    RESUME_DIRECTORY,
    TEMP_DIRECTORY,
    UPLOAD_CHUNK_SIZE,
    UPLOAD_DIRECTORY,
)

DIRECTORIES = {
    "profile": PROFILE_DIRECTORY,
    "projects": PROJECT_DIRECTORY,
    "certificates": CERTIFICATE_DIRECTORY,
    "companies": COMPANY_DIRECTORY,
    "education": EDUCATION_DIRECTORY,
    "achievements": ACHIEVEMENT_DIRECTORY,
    "resumes": RESUME_DIRECTORY,
    "temp": TEMP_DIRECTORY,
}


for directory in DIRECTORIES.values():
    directory.mkdir(
        parents=True,
        exist_ok=True,
    )


class FileSizeLimitExceededError(Exception):
    """
    Raised when an uploaded file exceeds the configured size limit.
    """


def save_file(
    file: UploadFile,
    folder: UploadFolder,
    max_size: int | None = MAX_FILE_SIZE,
    chunk_size: int = UPLOAD_CHUNK_SIZE,
) -> tuple[str, int]:
    """
    Stream-save an uploaded file into the specified folder while enforcing
    an optional maximum byte limit.

    Returns a tuple of (saved_file_path, total_bytes_written).
    """

    if folder not in DIRECTORIES:
        raise ValueError(
            f"Invalid upload folder: {folder}"
        )

    extension = Path(
        file.filename or ""
    ).suffix.lower()

    filename = (
        f"{uuid4().hex}{extension}"
    )

    destination = (
        DIRECTORIES[folder] / filename
    )

    if hasattr(file.file, "seekable") and file.file.seekable():
        file.file.seek(0)

    total_bytes = 0

    try:
        with destination.open("wb") as buffer:
            while True:
                chunk = file.file.read(chunk_size)
                if not chunk:
                    break

                total_bytes += len(chunk)

                if max_size is not None and total_bytes > max_size:
                    raise FileSizeLimitExceededError(
                        f"File exceeds maximum allowed size of {max_size} bytes."
                    )

                buffer.write(chunk)
    except Exception:
        destination.unlink(missing_ok=True)
        raise

    return str(destination), total_bytes


def delete_file(
    file_path: str,
) -> bool:
    """
    Delete a file from storage.
    """

    if not file_path or not file_path.strip() or "\x00" in file_path:
        raise ValueError("Invalid file path.")

    raw_path = Path(file_path)

    if raw_path.is_absolute() or ".." in raw_path.parts:
        raise ValueError("Invalid file path.")

    upload_root = UPLOAD_DIRECTORY.resolve()
    target = raw_path.resolve()

    if not target.is_relative_to(upload_root) or target == upload_root:
        raise ValueError("Invalid file path.")

    if raw_path.is_symlink():
        raise ValueError("Invalid file path.")

    if not target.exists():
        return False

    if not target.is_file():
        raise ValueError("Invalid file path.")

    target.unlink()

    return True