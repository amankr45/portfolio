"""
File Storage Utility

Handles saving uploaded files.
"""

import shutil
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
    PROFILE_DIRECTORY,
    PROJECT_DIRECTORY,
    RESUME_DIRECTORY,
    TEMP_DIRECTORY,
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


def save_file(
    file: UploadFile,
    folder: UploadFolder,
) -> str:
    """
    Save uploaded file into the specified folder.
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

    destination = (
        DIRECTORIES[folder] / filename
    )

    with destination.open("wb") as buffer:
        shutil.copyfileobj(
            file.file,
            buffer,
        )

    return str(destination)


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