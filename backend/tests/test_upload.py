"""
Upload Endpoint and Static Serving Header Tests
"""

from pathlib import Path
import struct
import zlib

import pytest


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


def _make_valid_pdf() -> bytes:
    """
    Build a minimal structurally valid PDF payload.
    """

    return (
        b"%PDF-1.4\n"
        b"1 0 obj\n<< /Type /Catalog >>\nendobj\n"
        b"trailer\n<< /Root 1 0 R >>\n"
        b"%%EOF\n"
    )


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
