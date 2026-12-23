"""
Upload Tests

Unit tests, API tests, and memory benchmark for chunked file uploads.
"""

import io
import tracemalloc
from pathlib import Path

import pytest
from fastapi import HTTPException, UploadFile
from starlette.datastructures import Headers

from app.constants.upload_folder import UploadFolder
from app.core import file_storage
from app.core.file_storage import save_file
from app.core.upload_config import MAX_FILE_SIZE
from app.services.upload_service import UploadService


class _ChunkedZeroStream:
    """
    File-like stream that generates bytes on demand without buffering
    the full payload in memory.
    """

    def __init__(self, total_bytes: int):
        self._remaining = total_bytes

    def read(self, size: int = -1) -> bytes:
        if self._remaining <= 0:
            return b""

        if size is None or size < 0 or size > self._remaining:
            to_read = self._remaining
        else:
            to_read = size

        self._remaining -= to_read
        return b"\x00" * to_read


class _FailingMidStream:
    """
    File-like stream that returns one chunk and then raises an OSError.
    """

    def __init__(self):
        self._calls = 0

    def read(self, size: int = -1) -> bytes:
        self._calls += 1
        if self._calls == 1:
            return b"partial-data"
        raise OSError("Simulated mid-stream read failure")


def _make_upload_file(
    file_obj,
    filename: str,
    content_type: str,
) -> UploadFile:
    return UploadFile(
        file=file_obj,
        filename=filename,
        headers=Headers({"content-type": content_type}),
    )


@pytest.fixture()
def isolated_upload_dirs(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
) -> dict[str, Path]:
    """
    Redirect file_storage.DIRECTORIES to temporary directories for test isolation.
    """

    patched_dirs: dict[str, Path] = {}
    for folder_name in file_storage.DIRECTORIES:
        folder_path = tmp_path / folder_name
        folder_path.mkdir(parents=True, exist_ok=True)
        patched_dirs[folder_name] = folder_path

    monkeypatch.setattr(file_storage, "DIRECTORIES", patched_dirs)
    return patched_dirs


def test_upload_valid_file_via_service(
    isolated_upload_dirs: dict[str, Path],
):
    """
    UploadService.upload should save a valid file and return accurate metadata.
    """

    payload = b"\x89PNG\r\n\x1a\n" + b"a" * 1024
    upload_file = _make_upload_file(
        io.BytesIO(payload),
        filename="avatar.png",
        content_type="image/png",
    )

    service = UploadService()
    response = service.upload(
        file=upload_file,
        folder=UploadFolder.PROFILE,
    )

    saved_path = Path(response.file_path)
    assert saved_path.exists()
    assert saved_path.read_bytes() == payload
    assert response.file_size == len(payload)
    assert response.content_type == "image/png"
    assert response.filename == saved_path.name
    assert response.file_url == f"/{response.file_path}"

    profile_files = list(isolated_upload_dirs["profile"].iterdir())
    assert profile_files == [saved_path]


def test_upload_valid_file_via_api(
    client,
    isolated_upload_dirs: dict[str, Path],
):
    """
    POST /upload should return HTTP 201 and persist a valid file.
    """

    payload = b"%PDF-1.4\n" + b"b" * 2048
    response = client.post(
        "/upload",
        params={"folder": UploadFolder.RESUMES.value},
        files={"file": ("resume.pdf", payload, "application/pdf")},
    )

    assert response.status_code == 201
    body = response.json()
    saved_path = Path(body["file_path"])
    assert saved_path.exists()
    assert saved_path.read_bytes() == payload
    assert body["file_size"] == len(payload)
    assert body["content_type"] == "application/pdf"
    assert body["filename"] == saved_path.name
    assert body["file_url"] == f"/{body['file_path']}"


def test_upload_exact_max_size_boundary(
    isolated_upload_dirs: dict[str, Path],
):
    """
    Uploads whose size equals MAX_FILE_SIZE (10 MB) exactly must be accepted.
    """

    upload_file = _make_upload_file(
        _ChunkedZeroStream(MAX_FILE_SIZE),
        filename="boundary.pdf",
        content_type="application/pdf",
    )

    service = UploadService()
    response = service.upload(
        file=upload_file,
        folder=UploadFolder.PROJECTS,
    )

    saved_path = Path(response.file_path)
    assert saved_path.exists()
    assert saved_path.stat().st_size == MAX_FILE_SIZE
    assert response.file_size == MAX_FILE_SIZE

    project_files = list(isolated_upload_dirs["projects"].iterdir())
    assert project_files == [saved_path]


def test_upload_oversized_rejected_and_cleans_up(
    isolated_upload_dirs: dict[str, Path],
):
    """
    Uploads exceeding MAX_FILE_SIZE by even 1 byte must be rejected with HTTP 400
    and leave no temporary or partial files behind.
    """

    upload_file = _make_upload_file(
        _ChunkedZeroStream(MAX_FILE_SIZE + 1),
        filename="too_large.png",
        content_type="image/png",
    )

    service = UploadService()
    with pytest.raises(HTTPException) as exc_info:
        service.upload(
            file=upload_file,
            folder=UploadFolder.PROJECTS,
        )

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail == "Maximum file size is 10 MB."
    assert list(isolated_upload_dirs["projects"].iterdir()) == []


def test_upload_invalid_extension_rejected(
    client,
    isolated_upload_dirs: dict[str, Path],
):
    """
    Uploads with a disallowed file extension must be rejected with HTTP 400.
    """

    response = client.post(
        "/upload",
        params={"folder": UploadFolder.TEMP.value},
        files={"file": ("malware.exe", b"data", "image/png")},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Only JPG, JPEG, PNG, WEBP and PDF files are allowed."
    )
    assert list(isolated_upload_dirs["temp"].iterdir()) == []


def test_upload_invalid_content_type_rejected(
    client,
    isolated_upload_dirs: dict[str, Path],
):
    """
    Uploads with an unsupported MIME content type must be rejected with HTTP 400.
    """

    response = client.post(
        "/upload",
        params={"folder": UploadFolder.TEMP.value},
        files={"file": ("photo.png", b"data", "application/octet-stream")},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Unsupported file type."
    assert list(isolated_upload_dirs["temp"].iterdir()) == []


def test_save_file_cleans_up_temp_file_on_mid_stream_error(
    isolated_upload_dirs: dict[str, Path],
):
    """
    If reading the upload stream fails mid-transfer, save_file must remove
    the temporary file and leave no partial artifacts behind.
    """

    upload_file = _make_upload_file(
        _FailingMidStream(),
        filename="broken.jpg",
        content_type="image/jpeg",
    )

    with pytest.raises(OSError, match="Simulated mid-stream read failure"):
        save_file(
            file=upload_file,
            folder=UploadFolder.TEMP,
        )

    assert list(isolated_upload_dirs["temp"].iterdir()) == []


def test_rejected_12mb_upload_peak_memory_under_1mb(
    isolated_upload_dirs: dict[str, Path],
):
    """
    A rejected 12 MB upload should stream in bounded chunks and keep peak
    heap memory well under 1 MB (down from 12.0 MB when fully buffered).
    """

    upload_file = _make_upload_file(
        _ChunkedZeroStream(12 * 1024 * 1024),
        filename="oversized_12mb.pdf",
        content_type="application/pdf",
    )
    service = UploadService()

    tracemalloc.start()
    try:
        with pytest.raises(HTTPException) as exc_info:
            service.upload(
                file=upload_file,
                folder=UploadFolder.RESUMES,
            )
        _, peak_bytes = tracemalloc.get_traced_memory()
    finally:
        tracemalloc.stop()

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail == "Maximum file size is 10 MB."
    assert list(isolated_upload_dirs["resumes"].iterdir()) == []
    assert peak_bytes < 1024 * 1024
