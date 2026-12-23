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

    path = Path(file_path)

    if not path.exists():
        return False

    path.unlink()

    return True


def list_files(
    folder: UploadFolder | None = None,
) -> list[dict]:
    """
    List uploaded files, optionally filtered by folder.
    """

    import mimetypes

    folders = (
        {folder.value: DIRECTORIES[folder.value]}
        if folder is not None
        else DIRECTORIES
    )

    items: list[dict] = []
    for folder_name, directory in folders.items():
        if not directory.exists():
            continue
        for entry in sorted(directory.iterdir()):
            if not entry.is_file():
                continue
            file_path = str(entry)
            content_type, _ = mimetypes.guess_type(entry.name)
            items.append(
                {
                    "filename": entry.name,
                    "file_path": file_path,
                    "file_url": f"/{file_path}",
                    "content_type": content_type or "application/octet-stream",
                    "file_size": entry.stat().st_size,
                    "folder": folder_name,
                }
            )

    return items