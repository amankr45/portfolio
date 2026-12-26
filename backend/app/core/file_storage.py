"""
File Storage Utility

Handles saving uploaded files.
"""

from collections.abc import Callable
import mimetypes
import os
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
    UPLOAD_DIRECTORY,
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
    max_size: int | None = MAX_FILE_SIZE,
    chunk_size: int = UPLOAD_CHUNK_SIZE,
    validator: Callable[[Path, int], None] | None = None,
) -> tuple[str, int]:
    """
    Stream-save an uploaded file in chunks into the specified folder while
    enforcing an optional maximum byte limit and optional pre-commit validator.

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

    target_dir = DIRECTORIES[folder]
    target_dir.mkdir(
        parents=True,
        exist_ok=True,
    )

    destination = (
        target_dir / filename
    )

    if hasattr(file.file, "seekable") and file.file.seekable():
        file.file.seek(0)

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

                if max_size is not None and total_bytes > max_size:
                    raise FileSizeLimitExceededError(
                        f"File exceeds maximum allowed size of {max_size} bytes."
                    )

                temp_file.write(chunk)

        if validator is not None:
            validator(temp_path, total_bytes)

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


def list_files(
    folder: UploadFolder | None = None,
    limit: int = 24,
    offset: int = 0,
) -> dict:
    """
    List uploaded files with pagination, optionally filtered by folder.
    """

    folders = (
        {folder.value: DIRECTORIES[folder.value]}
        if folder is not None
        else DIRECTORIES
    )

    all_entries: list[tuple[str, os.DirEntry[str]]] = []
    for folder_name, directory in folders.items():
        try:
            with os.scandir(directory) as scanner:
                folder_entries = [
                    entry
                    for entry in scanner
                    if not entry.name.startswith(".")
                    and entry.is_file(follow_symlinks=False)
                ]
        except FileNotFoundError:
            continue

        folder_entries.sort(key=lambda entry: entry.name)
        for entry in folder_entries:
            all_entries.append((folder_name, entry))

    total = len(all_entries)
    page_entries = all_entries[offset : offset + limit]

    items: list[dict] = []
    for folder_name, entry in page_entries:
        try:
            file_size = entry.stat(follow_symlinks=False).st_size
        except FileNotFoundError:
            continue

        file_path = entry.path
        content_type, _ = mimetypes.guess_type(entry.name)
        items.append(
            {
                "filename": entry.name,
                "file_path": file_path,
                "file_url": f"/{file_path}",
                "content_type": content_type or "application/octet-stream",
                "file_size": file_size,
                "folder": folder_name,
            }
        )

    return {
        "items": items,
        "total": total,
        "limit": limit,
        "offset": offset,
        "has_more": offset + len(items) < total,
    }