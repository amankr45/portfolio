"""
Upload Tests
"""

from pathlib import Path

import pytest

from app.core.file_storage import (
    DIRECTORIES,
    delete_file,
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
