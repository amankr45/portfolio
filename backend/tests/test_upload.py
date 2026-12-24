"""
Upload Tests

Unit tests, API tests, and memory benchmark for chunked file uploads and
upload directory containment in file deletion.
"""

import io
import tracemalloc
from pathlib import Path

import pytest
from fastapi import HTTPException, UploadFile
from starlette.datastructures import Headers

from app.constants.upload_folder import UploadFolder
from app.core import file_storage
from app.core.file_storage import (
    DIRECTORIES,
    delete_file,
    save_file,
)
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


@pytest.fixture()
def isolated_upload_dir(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> Path:
    """
    Run upload tests in an isolated temporary working directory with upload folders.
    """

    monkeypatch.chdir(tmp_path)

    for directory in DIRECTORIES.values():
        directory.mkdir(
            parents=True,
            exist_ok=True,
        )

    return tmp_path


def test_delete_file_removes_regular_file_inside_uploads(
    isolated_upload_dir: Path,
):
    """
    delete_file deletes a regular file inside UPLOAD_DIRECTORY and returns True.
    """

    target = isolated_upload_dir / "uploads" / "profile" / "avatar.png"
    target.write_bytes(b"png-bytes")

    assert delete_file("uploads/profile/avatar.png") is True
    assert not target.exists()


def test_delete_file_returns_false_for_missing_file_inside_uploads(
    isolated_upload_dir: Path,
):
    """
    delete_file returns False when a valid in-bounds path does not exist.
    """

    assert delete_file("uploads/profile/missing.png") is False


@pytest.mark.parametrize(
    "invalid_path",
    [
        "",
        "   ",
        "../canary.txt",
        "uploads/../canary.txt",
        "uploads/profile/../../canary.txt",
        "uploads",
        "uploads/profile",
        "other_dir/canary.txt",
        "uploads_other/canary.txt",
    ],
)
def test_delete_file_rejects_invalid_and_traversal_paths(
    isolated_upload_dir: Path,
    invalid_path: str,
):
    """
    delete_file raises ValueError for empty, traversal, out-of-bounds,
    and directory paths.
    """

    canary = isolated_upload_dir / "canary.txt"
    canary.write_text("keep")

    other_file = isolated_upload_dir / "other_dir" / "canary.txt"
    other_file.parent.mkdir(parents=True, exist_ok=True)
    other_file.write_text("keep")

    sibling_file = isolated_upload_dir / "uploads_other" / "canary.txt"
    sibling_file.parent.mkdir(parents=True, exist_ok=True)
    sibling_file.write_text("keep")

    with pytest.raises(ValueError, match="Invalid file path."):
        delete_file(invalid_path)

    assert canary.exists()
    assert other_file.exists()
    assert sibling_file.exists()
    assert (isolated_upload_dir / "uploads" / "profile").is_dir()


def test_delete_file_rejects_absolute_path(
    isolated_upload_dir: Path,
):
    """
    delete_file raises ValueError for absolute paths, even if targeting inside uploads.
    """

    outside_file = isolated_upload_dir / "canary_abs.txt"
    outside_file.write_text("keep")

    inside_file = isolated_upload_dir / "uploads" / "temp" / "inside.png"
    inside_file.write_bytes(b"data")

    with pytest.raises(ValueError, match="Invalid file path."):
        delete_file(str(outside_file.resolve()))

    with pytest.raises(ValueError, match="Invalid file path."):
        delete_file(str(inside_file.resolve()))

    assert outside_file.exists()
    assert inside_file.exists()


def test_delete_file_rejects_symlinks(
    isolated_upload_dir: Path,
):
    """
    delete_file raises ValueError for symlinks pointing outside or inside uploads.
    """

    outside_target = isolated_upload_dir / "outside_secret.txt"
    outside_target.write_text("secret")

    outside_link = isolated_upload_dir / "uploads" / "temp" / "escape_link.txt"
    outside_link.symlink_to(outside_target)

    inside_target = isolated_upload_dir / "uploads" / "temp" / "real.txt"
    inside_target.write_text("real")

    inside_link = isolated_upload_dir / "uploads" / "temp" / "inside_link.txt"
    inside_link.symlink_to(inside_target)

    with pytest.raises(ValueError, match="Invalid file path."):
        delete_file("uploads/temp/escape_link.txt")

    with pytest.raises(ValueError, match="Invalid file path."):
        delete_file("uploads/temp/inside_link.txt")

    assert outside_target.exists()
    assert outside_link.is_symlink()
    assert inside_target.exists()
    assert inside_link.is_symlink()


def test_upload_and_delete_valid_file_api(
    client,
    isolated_upload_dir: Path,
):
    """
    POST /upload followed by DELETE /upload deletes the uploaded file and returns 204.
    """

    upload_response = client.post(
        "/upload",
        params={"folder": "profile"},
        files={
            "file": (
                "avatar.png",
                b"\x89PNG\r\n\x1a\nfake-png-content",
                "image/png",
            ),
        },
    )

    assert upload_response.status_code == 201
    file_path = upload_response.json()["file_path"]
    uploaded_file = isolated_upload_dir / file_path
    assert uploaded_file.is_file()

    delete_response = client.delete(
        "/upload",
        params={"file_path": file_path},
    )

    assert delete_response.status_code == 204
    assert not uploaded_file.exists()


def test_delete_missing_file_inside_uploads_returns_404(
    client,
    isolated_upload_dir: Path,
):
    """
    DELETE /upload returns 404 when a valid in-bounds file does not exist.
    """

    response = client.delete(
        "/upload",
        params={"file_path": "uploads/profile/does-not-exist.png"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "File not found."


def test_delete_traversal_and_absolute_paths_return_400(
    client,
    isolated_upload_dir: Path,
):
    """
    DELETE /upload returns 400 and leaves files intact for traversal and absolute paths.
    """

    canary_rel = isolated_upload_dir / "canary_rel.txt"
    canary_rel.write_text("rel-canary")

    canary_abs = isolated_upload_dir / "canary_abs.txt"
    canary_abs.write_text("abs-canary")

    rel_response = client.delete(
        "/upload",
        params={"file_path": "../canary_rel.txt"},
    )
    assert rel_response.status_code == 400
    assert rel_response.json()["detail"] == "Invalid file path."
    assert canary_rel.exists()

    nested_rel_response = client.delete(
        "/upload",
        params={"file_path": "uploads/../canary_rel.txt"},
    )
    assert nested_rel_response.status_code == 400
    assert nested_rel_response.json()["detail"] == "Invalid file path."
    assert canary_rel.exists()

    abs_response = client.delete(
        "/upload",
        params={"file_path": str(canary_abs.resolve())},
    )
    assert abs_response.status_code == 400
    assert abs_response.json()["detail"] == "Invalid file path."
    assert canary_abs.exists()


def test_delete_directory_paths_return_400(
    client,
    isolated_upload_dir: Path,
):
    """
    DELETE /upload returns 400 for upload root and subdirectory paths.
    """

    for dir_path in ("uploads", "uploads/profile"):
        response = client.delete(
            "/upload",
            params={"file_path": dir_path},
        )
        assert response.status_code == 400
        assert response.json()["detail"] == "Invalid file path."

    assert (isolated_upload_dir / "uploads" / "profile").is_dir()


def test_delete_symlink_pointing_outside_uploads_returns_400(
    client,
    isolated_upload_dir: Path,
):
    """
    DELETE /upload returns 400 and leaves both target and symlink intact
    for symlinks escaping uploads.
    """

    outside_target = isolated_upload_dir / "outside_canary.txt"
    outside_target.write_text("do-not-delete")

    symlink_path = isolated_upload_dir / "uploads" / "temp" / "evil_symlink.txt"
    symlink_path.symlink_to(outside_target)

    response = client.delete(
        "/upload",
        params={"file_path": "uploads/temp/evil_symlink.txt"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Invalid file path."
    assert outside_target.exists()
    assert symlink_path.is_symlink()
