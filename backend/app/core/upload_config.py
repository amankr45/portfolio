"""
Upload Configuration
"""

from pathlib import Path

UPLOAD_DIRECTORY = Path("uploads")

PROFILE_DIRECTORY = (
    UPLOAD_DIRECTORY / "profile"
)

PROJECT_DIRECTORY = (
    UPLOAD_DIRECTORY / "projects"
)

CERTIFICATE_DIRECTORY = (
    UPLOAD_DIRECTORY / "certificates"
)

COMPANY_DIRECTORY = (
    UPLOAD_DIRECTORY / "companies"
)

EDUCATION_DIRECTORY = (
    UPLOAD_DIRECTORY / "education"
)

ACHIEVEMENT_DIRECTORY = (
    UPLOAD_DIRECTORY / "achievements"
)

RESUME_DIRECTORY = (
    UPLOAD_DIRECTORY / "resumes"
)

TEMP_DIRECTORY = (
    UPLOAD_DIRECTORY / "temp"
)

MAX_FILE_SIZE = 10 * 1024 * 1024

UPLOAD_CHUNK_SIZE = 64 * 1024

MULTIPART_OVERHEAD_ALLOWANCE = 64 * 1024

MAX_UPLOAD_REQUEST_BODY_SIZE = (
    MAX_FILE_SIZE + MULTIPART_OVERHEAD_ALLOWANCE
)

EXTENSION_CONTENT_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".pdf": "application/pdf",
}

ALLOWED_IMAGE_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
}

ALLOWED_EXTENSIONS = set(
    EXTENSION_CONTENT_TYPES.keys()
)

ALLOWED_CONTENT_TYPES = set(
    EXTENSION_CONTENT_TYPES.values()
)