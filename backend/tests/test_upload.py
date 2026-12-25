"""
Upload API, Streaming Size Limits, Magic-Byte Validation, and Delete Containment Tests
"""

import asyncio
import io
import json
import os
from pathlib import Path
import signal
import socket
import struct
import subprocess
import sys
import time
import tracemalloc
import zlib

from fastapi import HTTPException, UploadFile
import httpx
import pytest
from starlette.datastructures import Headers

from app.constants.upload_folder import UploadFolder
from app.core import file_storage
from app.core.file_storage import (
    DIRECTORIES,
    delete_file,
    save_file,
)
from app.core.security import create_access_token
from app.core.upload_config import (
    MAX_FILE_SIZE,
    MAX_UPLOAD_REQUEST_BODY_SIZE,
    TEMP_DIRECTORY,
    UPLOAD_CHUNK_SIZE,
)
from app.services.upload_service import UploadService
from tests.conftest import (
    TEST_ADMIN_PASSWORD_HASH,
    TEST_ADMIN_USERNAME,
    TEST_JWT_SECRET_KEY,
)


def _get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _list_temp_files() -> set[str]:
    TEMP_DIRECTORY.mkdir(parents=True, exist_ok=True)
    return {path.name for path in TEMP_DIRECTORY.iterdir()}


def _make_valid_png() -> bytes:
    """
    Build a minimal valid 1x1 RGB PNG payload with valid chunk CRCs.
    """

    def _chunk(chunk_type: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return (
            struct.pack(">I", len(data))
            + chunk_type
            + data
            + struct.pack(">I", crc)
        )

    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    raw_scanline = b"\x00\xff\x00\x00"
    idat = zlib.compress(raw_scanline)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"IDAT", idat)
        + _chunk(b"IEND", b"")
    )


def _make_valid_jpeg() -> bytes:
    """
    Build a minimal structurally valid JPEG payload with SOI, APP0, and EOI.
    """

    app0_data = b"JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00"
    app0_segment = (
        b"\xff\xe0"
        + struct.pack(">H", len(app0_data) + 2)
        + app0_data
    )
    return b"\xff\xd8" + app0_segment + b"\xff\xd9"


def _make_valid_webp() -> bytes:
    """
    Build a minimal structurally valid RIFF/WEBP payload with a VP8L chunk.
    """

    vp8l_payload = b"\x2f\x00\x00\x00\x00\x10\x07\x10\x11\x11\x88\x88\xfe\x07\x00"
    vp8l_chunk = (
        b"VP8L"
        + struct.pack("<I", len(vp8l_payload))
        + vp8l_payload
        + (b"\x00" if len(vp8l_payload) % 2 else b"")
    )
    riff_size = 4 + len(vp8l_chunk)
    return b"RIFF" + struct.pack("<I", riff_size) + b"WEBP" + vp8l_chunk


def _make_valid_pdf(total_size: int | None = None) -> bytes:
    """
    Build a minimal structurally valid PDF payload, optionally padded to total_size.
    """

    header = (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog >>\nendobj\n"
        b"trailer\n<< /Root 1 0 R >>\n"
    )
    footer = b"%%EOF\n"
    if total_size is None:
        return header + footer

    padding_size = total_size - len(header) - len(footer)
    assert padding_size >= 0
    return header + (b"%" + b"A" * (padding_size - 2) + b"\n" if padding_size >= 2 else b"\n" * padding_size) + footer


class _ChunkedZeroStream:
    """
    File-like stream that generates bytes on demand without buffering
    the full payload in memory.
    """

    def __init__(
        self,
        total_bytes: int,
        prefix: bytes = b"",
        suffix: bytes = b"",
    ):
        self._prefix = prefix
        self._suffix = suffix
        self._middle_remaining = max(0, total_bytes - len(prefix) - len(suffix))
        self._prefix_offset = 0
        self._suffix_offset = 0

    def read(self, size: int = -1) -> bytes:
        total_left = (
            (len(self._prefix) - self._prefix_offset)
            + self._middle_remaining
            + (len(self._suffix) - self._suffix_offset)
        )
        if total_left <= 0:
            return b""

        if size is None or size < 0 or size > total_left:
            to_read = total_left
        else:
            to_read = size

        chunks: list[bytes] = []
        remaining = to_read

        if remaining > 0 and self._prefix_offset < len(self._prefix):
            take = min(remaining, len(self._prefix) - self._prefix_offset)
            chunks.append(self._prefix[self._prefix_offset : self._prefix_offset + take])
            self._prefix_offset += take
            remaining -= take

        if remaining > 0 and self._middle_remaining > 0:
            take = min(remaining, self._middle_remaining)
            chunks.append(b"\x00" * take)
            self._middle_remaining -= take
            remaining -= take

        if remaining > 0 and self._suffix_offset < len(self._suffix):
            take = min(remaining, len(self._suffix) - self._suffix_offset)
            chunks.append(self._suffix[self._suffix_offset : self._suffix_offset + take])
            self._suffix_offset += take

        return b"".join(chunks)


class _ChunkedValidPdfStream:
    """
    File-like stream that emits a structurally valid PDF of exact total_bytes
    without buffering the full payload in memory.
    """

    def __init__(self, total_bytes: int):
        self._prefix = b"%PDF-1.4\n%"
        self._suffix = b"\n%%EOF\n"
        assert total_bytes >= len(self._prefix) + len(self._suffix)
        self._total = total_bytes
        self._pos = 0

    def read(self, size: int = -1) -> bytes:
        if self._pos >= self._total:
            return b""

        remaining = self._total - self._pos
        to_read = remaining if size is None or size < 0 else min(size, remaining)
        start = self._pos
        end = start + to_read
        self._pos = end

        suffix_start = self._total - len(self._suffix)
        parts: list[bytes] = []

        if start < len(self._prefix):
            parts.append(self._prefix[start : min(end, len(self._prefix))])

        pad_start = max(start, len(self._prefix))
        pad_end = min(end, suffix_start)
        if pad_end > pad_start:
            parts.append(b"A" * (pad_end - pad_start))

        if end > suffix_start:
            parts.append(self._suffix[max(0, start - suffix_start) : end - suffix_start])

        return b"".join(parts)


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


@pytest.fixture()
def cleanup_uploads():
    """
    Delete any files created during upload tests.
    """

    created_paths: list[Path] = []
    yield created_paths
    for file_path in created_paths:
        if file_path.exists():
            file_path.unlink()


def test_upload_valid_image_and_pdf_under_limit(client):
    """
    Valid image and PDF uploads under 10 MiB return HTTP 201 with accurate
    FileUploadResponse fields and can be deleted cleanly.
    """

    test_cases = [
        ("sample.png", _make_valid_png(), "image/png"),
        ("document.pdf", _make_valid_pdf(), "application/pdf"),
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

    payload = _make_valid_pdf(total_size=MAX_FILE_SIZE)
    response = client.post(
        "/upload?folder=temp",
        files={"file": ("boundary.pdf", payload, "application/pdf")},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["file_size"] == MAX_FILE_SIZE
    assert data["content_type"] == "application/pdf"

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
    token = create_access_token(subject=TEST_ADMIN_USERNAME)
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
            (b"authorization", f"Bearer {token}".encode("ascii")),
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
    token = create_access_token(subject=TEST_ADMIN_USERNAME)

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
    env["JWT_SECRET_KEY"] = TEST_JWT_SECRET_KEY
    env["ADMIN_USERNAME"] = TEST_ADMIN_USERNAME
    env["ADMIN_PASSWORD_HASH"] = TEST_ADMIN_PASSWORD_HASH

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
                    "Authorization": f"Bearer {token}",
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
                    "Authorization": f"Bearer {token}",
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


def test_upload_valid_file_via_service(
    isolated_upload_dirs: dict[str, Path],
):
    """
    UploadService.upload should save a valid file and return accurate metadata.
    """

    payload = _make_valid_png()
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

    payload = b"%PDF-1.4\n" + b"b" * 2048 + b"\n%%EOF\n"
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

    pdf_header = b"%PDF-1.4\n"
    pdf_trailer = b"\n%%EOF\n"
    padding_size = MAX_FILE_SIZE - len(pdf_header) - len(pdf_trailer)
    boundary_payload = pdf_header + (b"0" * padding_size) + pdf_trailer

    upload_file = _make_upload_file(
        _ChunkedZeroStream(
            MAX_FILE_SIZE,
            prefix=b"%PDF-1.4\n",
            suffix=b"\n%%EOF\n",
        ),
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
    assert response.json()["detail"] == "Unsupported or mismatched file type."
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


@pytest.mark.parametrize(
    ("filename", "content_type", "payload", "expected_content_type", "expect_attachment"),
    [
        ("photo.jpg", "image/jpeg", _make_valid_jpeg(), "image/jpeg", False),
        ("photo.jpeg", "image/jpeg", _make_valid_jpeg(), "image/jpeg", False),
        ("PHOTO.JPG", "image/jpeg", _make_valid_jpeg(), "image/jpeg", False),
        ("image.png", "image/png", _make_valid_png(), "image/png", False),
        ("image.webp", "image/webp", _make_valid_webp(), "image/webp", False),
        ("resume.pdf", "application/pdf", _make_valid_pdf(), "application/pdf", True),
        ("RESUME.PDF", "application/pdf", _make_valid_pdf(), "application/pdf", True),
    ],
)
def test_valid_uploads_and_hardened_headers(
    client,
    cleanup_uploads,
    filename,
    content_type,
    payload,
    expected_content_type,
    expect_attachment,
):
    """
    Valid JPEG, PNG, WEBP, and PDF files upload successfully and are served
    from /uploads with strict security headers.
    """

    upload_response = client.post(
        "/upload",
        params={"folder": "temp"},
        files={"file": (filename, payload, content_type)},
    )

    assert upload_response.status_code == 201
    body = upload_response.json()
    cleanup_uploads.append(Path(body["file_path"]))

    assert body["content_type"] == expected_content_type
    assert body["file_size"] == len(payload)
    assert body["file_url"].startswith("/uploads/temp/")

    fetch_response = client.get(body["file_url"])

    assert fetch_response.status_code == 200
    assert fetch_response.content == payload
    assert fetch_response.headers["x-content-type-options"] == "nosniff"
    assert (
        fetch_response.headers["content-security-policy"]
        == "default-src 'none'; sandbox"
    )

    if expect_attachment:
        assert fetch_response.headers.get("content-disposition") == "attachment"
    else:
        assert fetch_response.headers.get("content-disposition") is None


@pytest.mark.parametrize(
    ("filename", "content_type", "payload"),
    [
        ("marker.png", "image/png", b"<!-- benign-marker-not-a-real-png -->"),
        ("marker.pdf", "application/pdf", b"<!-- benign-marker-not-a-real-pdf -->"),
        ("marker.jpg", "image/jpeg", b"<script>alert(1)</script>"),
        ("marker.webp", "image/webp", b"<html>not a webp</html>"),
    ],
)
def test_reject_spoofed_marker_uploads(
    client,
    filename,
    content_type,
    payload,
):
    """
    Spoofed non-image / non-PDF payloads with allowed extensions and MIME types
    must be rejected with HTTP 400.
    """

    response = client.post(
        "/upload",
        params={"folder": "temp"},
        files={"file": (filename, payload, content_type)},
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    ("filename", "content_type", "payload"),
    [
        ("mismatch.png", "image/jpeg", _make_valid_png()),
        ("mismatch.jpg", "image/png", _make_valid_jpeg()),
        ("mismatch.pdf", "image/png", _make_valid_pdf()),
        ("wrong_bytes.jpg", "image/jpeg", _make_valid_png()),
        ("wrong_bytes.png", "image/png", _make_valid_pdf()),
        ("wrong_bytes.webp", "image/webp", _make_valid_jpeg()),
        ("wrong_bytes.pdf", "application/pdf", _make_valid_png()),
    ],
)
def test_reject_extension_mime_and_content_mismatches(
    client,
    filename,
    content_type,
    payload,
):
    """
    Files whose extension, Content-Type, and actual bytes do not all agree
    must be rejected with HTTP 400.
    """

    response = client.post(
        "/upload",
        params={"folder": "temp"},
        files={"file": (filename, payload, content_type)},
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    ("filename", "content_type", "payload"),
    [
        ("empty.png", "image/png", b""),
        ("empty.pdf", "application/pdf", b""),
        ("truncated.jpg", "image/jpeg", b"\xff\xd8\xff"),
        ("no_eoi.jpg", "image/jpeg", b"\xff\xd8\xff\xe0\x00\x10JFIF"),
        ("truncated.png", "image/png", b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"),
        ("trailing.png", "image/png", _make_valid_png() + b"<script>x</script>"),
        ("short.webp", "image/webp", b"RIFF\x04\x00\x00\x00WEBP"),
        ("bad_riff.webp", "image/webp", b"RIFF\xff\x00\x00\x00WEBPVP8 \x04\x00\x00\x00\x01\x02\x03\x04"),
        ("bad_fourcc.webp", "image/webp", b"RIFF\x10\x00\x00\x00WEBPFAKE\x04\x00\x00\x00\x01\x02\x03\x04"),
        ("no_eof.pdf", "application/pdf", b"%PDF-1.4\n1 0 obj\nendobj\n"),
        ("bad_version.pdf", "application/pdf", b"%PDF-9.9\n%%EOF\n"),
        ("script.html", "text/html", b"<html></html>"),
    ],
)
def test_reject_empty_truncated_and_malformed_uploads(
    client,
    filename,
    content_type,
    payload,
):
    """
    Empty, truncated, or malformed payloads must be rejected cleanly with HTTP 400
    without raising unhandled 500 errors.
    """

    response = client.post(
        "/upload",
        params={"folder": "temp"},
        files={"file": (filename, payload, content_type)},
    )

    assert response.status_code == 400


@pytest.mark.parametrize(
    ("folder", "filename", "content_type", "payload"),
    [
        ("projects", "probe.png", "image/png", b"plain-text-not-a-png-marker"),
        ("projects", "spoofed.jpg", "image/jpeg", b"plain-text-not-a-jpeg"),
        ("projects", "spoofed.webp", "image/webp", b"plain-text-not-a-webp"),
        ("resumes", "spoofed.pdf", "application/pdf", b"plain-text-not-a-pdf"),
    ],
)
def test_reject_spoofed_uploads_persist_no_files(
    client,
    isolated_upload_dirs: dict[str, Path],
    folder: str,
    filename: str,
    content_type: str,
    payload: bytes,
):
    """
    Spoofed uploads must be rejected with HTTP 400 before commit and leave
    zero persisted or temporary files in the target upload folder.
    """

    response = client.post(
        "/upload",
        params={"folder": folder},
        files={"file": (filename, payload, content_type)},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "File content does not match the declared file type."
    )
    assert list(isolated_upload_dirs[folder].iterdir()) == []
    list_response = client.get("/upload", params={"folder": folder})
    assert list_response.status_code == 200
    assert list_response.json() == []


def test_reject_empty_uploads_persist_no_files(
    client,
    isolated_upload_dirs: dict[str, Path],
):
    """
    Zero-byte uploads (both via API and via a size=None stream) must be
    rejected with HTTP 400 and leave zero files on disk.
    """

    for filename, content_type in (
        ("empty.png", "image/png"),
        ("empty.pdf", "application/pdf"),
    ):
        response = client.post(
            "/upload",
            params={"folder": "projects"},
            files={"file": (filename, b"", content_type)},
        )
        assert response.status_code == 400
        assert response.json()["detail"] == "Uploaded file is empty."
        assert list(isolated_upload_dirs["projects"].iterdir()) == []

    # Exercise pre-commit validator when UploadFile.size is None
    unknown_size_empty = UploadFile(
        file=io.BytesIO(b""),
        filename="empty_stream.png",
        size=None,
        headers=Headers({"content-type": "image/png"}),
    )
    service = UploadService()
    with pytest.raises(HTTPException) as exc_info:
        service.upload(file=unknown_size_empty, folder=UploadFolder.PROJECTS)

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail == "Uploaded file is empty."
    assert list(isolated_upload_dirs["projects"].iterdir()) == []


def _make_multichunk_png(min_chunk_bytes: int) -> bytes:
    """
    Build a structurally valid PNG with a tEXt chunk larger than min_chunk_bytes
    so _is_valid_png exercises multi-chunk CRC streaming with UPLOAD_CHUNK_SIZE.
    """

    def _chunk(chunk_type: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(chunk_type + data) & 0xFFFFFFFF
        return (
            struct.pack(">I", len(data))
            + chunk_type
            + data
            + struct.pack(">I", crc)
        )

    ihdr = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    idat = zlib.compress(b"\x00\xff\x00\x00")
    large_text = b"Comment\x00" + (b"A" * min_chunk_bytes)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"tEXt", large_text)
        + _chunk(b"IDAT", idat)
        + _chunk(b"IEND", b"")
    )


def _make_multichunk_jpeg(min_bytes: int) -> bytes:
    """
    Build a structurally valid JPEG larger than min_bytes so _is_valid_jpeg
    and _find_trimmed_end exercise multi-chunk scanning with UPLOAD_CHUNK_SIZE.
    """

    base = _make_valid_jpeg()
    body = bytearray(base[:-2])
    comment_data = b"X" * 30000
    comment_segment = (
        b"\xff\xfe"
        + struct.pack(">H", len(comment_data) + 2)
        + comment_data
    )
    while len(body) + 2 <= min_bytes:
        body.extend(comment_segment)
    body.extend(b"\xff\xd9")
    return bytes(body)


def _make_multichunk_webp(min_bytes: int) -> bytes:
    """
    Build a structurally valid WEBP payload larger than min_bytes.
    """

    vp8l_payload = b"\x2f" + (b"\x00" * min_bytes)
    if len(vp8l_payload) % 2:
        vp8l_payload += b"\x00"
    vp8l_chunk = (
        b"VP8L"
        + struct.pack("<I", len(vp8l_payload))
        + vp8l_payload
    )
    riff_size = 4 + len(vp8l_chunk)
    return b"RIFF" + struct.pack("<I", riff_size) + b"WEBP" + vp8l_chunk


@pytest.mark.parametrize(
    ("filename", "content_type", "payload"),
    [
        ("large.png", "image/png", _make_multichunk_png(UPLOAD_CHUNK_SIZE + 4096)),
        ("large.jpg", "image/jpeg", _make_multichunk_jpeg(UPLOAD_CHUNK_SIZE + 4096)),
        ("large.webp", "image/webp", _make_multichunk_webp(UPLOAD_CHUNK_SIZE + 4096)),
        ("large.pdf", "application/pdf", _make_valid_pdf(total_size=UPLOAD_CHUNK_SIZE + 4096)),
    ],
    ids=["png", "jpg", "webp", "pdf"],
)
def test_upload_valid_multichunk_files_above_chunk_size(
    client,
    isolated_upload_dirs: dict[str, Path],
    filename: str,
    content_type: str,
    payload: bytes,
):
    """
    Valid PNG, JPEG, WEBP, and PDF files larger than UPLOAD_CHUNK_SIZE must
    pass pre-commit chunked validation and return HTTP 201.
    """

    assert len(payload) > UPLOAD_CHUNK_SIZE
    response = client.post(
        "/upload",
        params={"folder": "projects"},
        files={"file": (filename, payload, content_type)},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["content_type"] == content_type
    assert body["file_size"] == len(payload)
    saved_path = Path(body["file_path"])
    assert saved_path.exists()
    assert saved_path.read_bytes() == payload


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
                _make_valid_png(),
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
