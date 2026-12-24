"""
Upload API & Size Limit Regression Tests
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
