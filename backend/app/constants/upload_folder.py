"""
Upload Folder Constants
"""

from enum import StrEnum


class UploadFolder(StrEnum):
    """
    Supported upload folders.
    """

    PROFILE = "profile"

    PROJECTS = "projects"

    CERTIFICATES = "certificates"

    COMPANIES = "companies"

    EDUCATION = "education"

    ACHIEVEMENTS = "achievements"

    RESUMES = "resumes"

    TEMP = "temp"
