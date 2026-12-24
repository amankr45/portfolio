"""
Upload API, Size Limit, and File Deletion Regression Tests
"""

import asyncio
import json
import os
from pathlib import Path
import signal
import socket
import subprocess
import sys
import time

from fastapi import HTTPException, UploadFile
import httpx
import pytest
from starlette.datastructures import Headers

from app.core.file_storage import (
    DIRECTORIES,
    delete_file,
)
from app.core.upload_config import (
    MAX_FILE_SIZE,
    MAX_UPLOAD_REQUEST_BODY_SIZE,
    TEMP_DIRECTORY,
)
from app.services.upload_service import UploadService


def _get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _list_temp_files() -> set[str]:
    TEMP_DIRECTORY.mkdir(parents=True, exist_ok=True)
    return {path.name for path in TEMP_DIRECTORY.iterdir()}


def test_upload_valid_image_and_pdf_under_limit(client):
    """
    Valid image and PDF uploads under 10 MiB return HTTP 201 with accurate
    FileUploadResponse fields and can be deleted cleanly.
    """

    test_cases = [
        ("sample.png", b"\x89PNG\r\n\x1a\n" + b"0" * 1024, "image/png"),
        ("document.pdf", b"%PDF-1.4\n" + b"1" * 2048, "application/pdf"),
    ]

    for filename, payload, content_type in test_cases:
        response = client.post(
            "/upload?folder=temp",
            files={"file": (filename, payload, content_type)},
        )

        assert response.status_code == 201
        data = response.json()
        assert data["content_type"] == content_type
        assert data["file_size"] == len(payload)
        assert data["file_url"] == f"/{data['file_path']}"
        assert data["filename"] == Path(data["file_path"]).name

        saved_path = Path(data["file_path"])
        try:
            assert saved_path.exists()
            assert saved_path.read_bytes() == payload
        finally:
            delete_response = client.delete(
                "/upload",
                params={"file_path": data["file_path"]},
            )
            assert delete_response.status_code == 204
            assert not saved_path.exists()


def test_upload_boundary_exact_max_file_size(client):
    """
    An upload of exactly MAX_FILE_SIZE (10 MiB) succeeds with HTTP 201 and
    reports the exact file size.
    """

    payload = b"A" * MAX_FILE_SIZE
    response = client.post(
        "/upload?folder=temp",
        files={"file": ("boundary.png", payload, "image/png")},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["file_size"] == MAX_FILE_SIZE
    assert data["content_type"] == "image/png"

    saved_path = Path(data["file_path"])
    try:
        assert saved_path.exists()
        assert saved_path.stat().st_size == MAX_FILE_SIZE
    finally:
        saved_path.unlink(missing_ok=True)


def test_upload_just_over_max_file_size_rejected_with_no_partial_file(client):
    """
    An upload of MAX_FILE_SIZE + 1 bytes passes the multipart overhead window
    in the ASGI middleware and is rejected by UploadService with HTTP 400
    without leaving a partial file on disk.
    """

    before_files = _list_temp_files()
    payload = b"B" * (MAX_FILE_SIZE + 1)

    response = client.post(
        "/upload?folder=temp",
        files={"file": ("slightly_over.png", payload, "image/png")},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Maximum file size is 10 MB."
    assert _list_temp_files() == before_files


def test_upload_oversized_content_length_rejected_early_with_413(client):
    """
    An upload whose Content-Length exceeds MAX_UPLOAD_REQUEST_BODY_SIZE is
    rejected immediately by UploadSizeLimitMiddleware with HTTP 413 and leaves
    no partial file on disk.
    """

    before_files = _list_temp_files()
    oversized_bytes = MAX_UPLOAD_REQUEST_BODY_SIZE + 1024

    response = client.post(
        "/upload?folder=temp",
        content=b"",
        headers={
            "Content-Type": "multipart/form-data; boundary=testboundary",
            "Content-Length": str(oversized_bytes),
        },
    )

    assert response.status_code == 413
    assert response.json()["detail"] == "Maximum file size is 10 MB."
    assert _list_temp_files() == before_files


def test_upload_service_streams_chunks_and_cleans_up_when_size_unknown():
    """
    When UploadFile.size is None, UploadService.upload streams in bounded
    chunks, aborts immediately once total_bytes > MAX_FILE_SIZE, raises
    HTTPException(400), and removes any partially written destination file.
    """

    class CountingOversizedStream:
        """File-like stream that tracks chunk reads and never buffers all data."""

        def __init__(self, total_size: int) -> None:
            self.total_size = total_size
            self.position = 0
            self.read_calls: list[int] = []

        def seekable(self) -> bool:
            return True

        def seek(self, offset: int, whence: int = 0) -> int:
            self.position = offset
            return self.position

        def read(self, size: int = -1) -> bytes:
            if size is None or size < 0:
                raise AssertionError("Unbounded read() must not be called")
            self.read_calls.append(size)
            remaining = self.total_size - self.position
            if remaining <= 0:
                return b""
            to_read = min(size, remaining)
            self.position += to_read
            return b"X" * to_read

    before_files = _list_temp_files()
    stream = CountingOversizedStream(total_size=18 * 1024 * 1024)
    upload_file = UploadFile(
        file=stream,  # type: ignore[arg-type]
        filename="oversized.png",
        size=None,
        headers=Headers({"content-type": "image/png"}),
    )

    service = UploadService()
    with pytest.raises(HTTPException) as exc_info:
        service.upload(file=upload_file, folder="temp")

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail == "Maximum file size is 10 MB."
    assert stream.position <= MAX_FILE_SIZE + 64 * 1024
    assert len(stream.read_calls) > 1
    assert all(call_size <= 64 * 1024 for call_size in stream.read_calls)
    assert _list_temp_files() == before_files


def test_upload_invalid_extension_and_content_type(client):
    """
    Disallowed file extensions and content types still return HTTP 400.
    """

    bad_ext = client.post(
        "/upload?folder=temp",
        files={"file": ("script.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400

    bad_type = client.post(
        "/upload?folder=temp",
        files={"file": ("fake.png", b"hello", "text/plain")},
    )
    assert bad_type.status_code == 400


def test_upload_chunked_transfer_without_content_length_rejected_with_413():
    """
    When Content-Length is absent (chunked transfer encoding), the ASGI
    middleware counts streamed request body bytes and aborts with HTTP 413
    as soon as MAX_UPLOAD_REQUEST_BODY_SIZE is exceeded.
    """

    from app.main import app

    before_files = _list_temp_files()
    boundary = "----ChunkedBoundary"
    header_part = (
        f"--{boundary}\r\n"
        'Content-Disposition: form-data; name="file"; filename="chunked.png"\r\n'
        "Content-Type: image/png\r\n\r\n"
    ).encode("utf-8")
    chunk_size = 256 * 1024
    total_chunks = (18 * 1024 * 1024) // chunk_size
    chunks_fed = 0
    sent_messages: list[dict] = []

    async def receive():
        nonlocal chunks_fed
        if chunks_fed == 0:
            chunks_fed += 1
            return {
                "type": "http.request",
                "body": header_part,
                "more_body": True,
            }
        if chunks_fed <= total_chunks:
            chunks_fed += 1
            return {
                "type": "http.request",
                "body": b"C" * chunk_size,
                "more_body": chunks_fed <= total_chunks,
            }
        return {"type": "http.request", "body": b"", "more_body": False}

    async def send(message):
        sent_messages.append(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0"},
        "http_version": "1.1",
        "method": "POST",
        "scheme": "http",
        "path": "/upload",
        "raw_path": b"/upload",
        "query_string": b"folder=temp",
        "headers": [
            (b"content-type", f"multipart/form-data; boundary={boundary}".encode("ascii")),
            (b"transfer-encoding", b"chunked"),
        ],
        "client": ("127.0.0.1", 12345),
        "server": ("127.0.0.1", 8000),
    }

    asyncio.run(app(scope, receive, send))

    start_msg = next(m for m in sent_messages if m["type"] == "http.response.start")
    body_bytes = b"".join(
        m.get("body", b"") for m in sent_messages if m["type"] == "http.response.body"
    )

    assert start_msg["status"] == 413
    assert json.loads(body_bytes)["detail"] == "Maximum file size is 10 MB."
    # Verify middleware aborted well before reading all 18 MiB (~72 chunks)
    assert chunks_fed < total_chunks
    assert _list_temp_files() == before_files


def test_live_server_oversized_upload_bounded_memory_and_chunked_rejection():
    """
    Verify against a live uvicorn FastAPI server with tracemalloc.start() that:
    1. An 18 MiB benign multipart upload (marker.png, image/png) with
       Content-Length is rejected early with bounded peak Python memory
       (<= 15 MiB) and leaves no file on disk.
    2. An 18 MiB chunked transfer-encoding upload (no Content-Length header)
       is also rejected early with bounded peak Python memory (<= 15 MiB)
       and leaves no file on disk.
    """

    before_files = _list_temp_files()
    port = _get_free_port()
    backend_dir = Path(__file__).resolve().parent.parent

    server_script = (
        "import json, tracemalloc, uvicorn\n"
        "from app.main import app\n"
        "config = uvicorn.Config(\n"
        "    app,\n"
        f"    host='127.0.0.1',\n"
        f"    port={port},\n"
        "    log_level='error',\n"
        ")\n"
        "server = uvicorn.Server(config)\n"
        "tracemalloc.start()\n"
        "try:\n"
        "    server.run()\n"
        "finally:\n"
        "    current, peak = tracemalloc.get_traced_memory()\n"
        "    tracemalloc.stop()\n"
        "    print('TRACEMALLOC_RESULT:' + json.dumps({'current': current, 'peak': peak}), flush=True)\n"
    )

    env = os.environ.copy()
    env["DATABASE_URL"] = "sqlite:///./test.db"
    env["SEED_DATABASE_ON_STARTUP"] = "false"

    proc = subprocess.Popen(
        [sys.executable, "-c", server_script],
        cwd=str(backend_dir),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )

    try:
        base_url = f"http://127.0.0.1:{port}"
        deadline = time.monotonic() + 15.0
        while time.monotonic() < deadline:
            try:
                health = httpx.get(f"{base_url}/", timeout=1.0)
                if health.status_code == 200:
                    break
            except httpx.HTTPError:
                time.sleep(0.1)
        else:
            raise RuntimeError("Live test server failed to start in time")

        # 1. Standard 18 MiB multipart upload (with Content-Length)
        boundary = "----PortfolioTestBoundary"
        header_part = (
            f"--{boundary}\r\n"
            'Content-Disposition: form-data; name="file"; filename="marker.png"\r\n'
            "Content-Type: image/png\r\n\r\n"
        ).encode("utf-8")
        footer_part = f"\r\n--{boundary}--\r\n".encode("utf-8")
        payload_size = 18 * 1024 * 1024
        chunk = b"A" * (64 * 1024)

        def multipart_chunks():
            yield header_part
            sent = 0
            while sent < payload_size:
                to_send = min(len(chunk), payload_size - sent)
                yield chunk[:to_send]
                sent += to_send
            yield footer_part

        total_length = len(header_part) + payload_size + len(footer_part)
        try:
            resp_cl = httpx.post(
                f"{base_url}/upload?folder=temp",
                content=multipart_chunks(),
                headers={
                    "Content-Type": f"multipart/form-data; boundary={boundary}",
                    "Content-Length": str(total_length),
                },
                timeout=30.0,
            )
            assert resp_cl.status_code in (400, 413)
        except (httpx.RemoteProtocolError, httpx.WriteError):
            # Server may close the connection immediately after sending 413
            pass

        # 2. Chunked transfer-encoding 18 MiB upload (no Content-Length)
        try:
            resp_chunked = httpx.post(
                f"{base_url}/upload?folder=temp",
                content=multipart_chunks(),
                headers={
                    "Content-Type": f"multipart/form-data; boundary={boundary}",
                },
                timeout=30.0,
            )
            assert resp_chunked.status_code in (400, 413)
        except (httpx.RemoteProtocolError, httpx.WriteError):
            # Server may close the connection mid-stream after sending 413
            pass

        # Verify server is still healthy after rejecting both oversized requests
        health_after = httpx.get(f"{base_url}/", timeout=5.0)
        assert health_after.status_code == 200
    finally:
        proc.send_signal(signal.SIGINT)
        stdout, stderr = proc.communicate(timeout=15)

    assert _list_temp_files() == before_files

    result_line = next(
        (
            line.split("TRACEMALLOC_RESULT:", 1)[1]
            for line in stdout.splitlines()
            if "TRACEMALLOC_RESULT:" in line
        ),
        None,
    )
    assert result_line is not None, f"Missing tracemalloc output. stdout={stdout!r}, stderr={stderr!r}"
    metrics = json.loads(result_line)
    assert metrics["peak"] <= 15 * 1024 * 1024, (
        f"Server peak memory exceeded 15 MiB: {metrics['peak']} bytes"
    )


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
    delete_file raises ValueError for empty, traversal, out-of-bounds, and directory paths.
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
    DELETE /upload returns 400 and leaves both target and symlink intact for symlinks escaping uploads.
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
