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

ALLOWED_EXTENSIONS = {
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".pdf",
}

ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
}