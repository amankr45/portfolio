"""
Upload Folder Constants
"""

from enum import Enum


class UploadFolder(str, Enum):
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