"""
File Storage Utility

Handles saving uploaded files.
"""

import tempfile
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
)


class FileSizeLimitExceededError(Exception):
    """
    Raised when an uploaded file exceeds the configured maximum size.
    """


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


def save_file(
    file: UploadFile,
    folder: UploadFolder,
    max_size: int = MAX_FILE_SIZE,
    chunk_size: int = UPLOAD_CHUNK_SIZE,
) -> tuple[str, int]:
    """
    Stream an uploaded file in chunks into the specified folder while
    enforcing a maximum byte size.
    """

    if folder not in DIRECTORIES:
        raise ValueError(
            f"Invalid upload folder: {folder}"
        )

    extension = Path(
        file.filename
    ).suffix.lower()

    filename = (
        f"{uuid4().hex}{extension}"
    )

    target_dir = DIRECTORIES[folder]
    target_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    destination = (
        target_dir / filename
    )

    temp_path: Path | None = None
    total_bytes = 0

    try:
        with tempfile.NamedTemporaryFile(
            mode="wb",
            dir=target_dir,
            prefix=f".{filename}.",
            suffix=".tmp",
            delete=False,
        ) as temp_file:
            temp_path = Path(temp_file.name)

            while True:
                chunk = file.file.read(chunk_size)

                if not chunk:
                    break

                total_bytes += len(chunk)

                if total_bytes > max_size:
                    raise FileSizeLimitExceededError(
                        f"File size exceeds maximum limit of {max_size} bytes."
                    )

                temp_file.write(chunk)

        temp_path.replace(destination)
    except BaseException:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)
        raise

    return str(destination), total_bytes


def delete_file(
    file_path: str,
) -> bool:
    """
    Delete a file from storage.
    """

    path = Path(file_path)

    if not path.exists():
        return False

    path.unlink()

    return True