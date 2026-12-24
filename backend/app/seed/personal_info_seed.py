"""
Personal Information Seeder

Seeds default personal information.
"""

from sqlalchemy.orm import Session

from app.core.upload_config import RESUME_DIRECTORY
from app.models.personal_info import PersonalInfo
from app.repositories.personal_info_repository import (
    PersonalInfoRepository,
)
from app.seed.utils import (
    log_skip,
    log_success,
)

DEFAULT_RESUME_FILENAME = "aman_kumar_resume.pdf"
DEFAULT_RESUME_URL = f"/uploads/resumes/{DEFAULT_RESUME_FILENAME}"


def _build_minimal_resume_pdf() -> bytes:
    """
    Build a minimal valid single-page PDF for the seeded default resume.
    """

    stream = (
        b"BT\n"
        b"/F1 18 Tf\n"
        b"72 740 Td\n"
        b"(Aman Kumar - Backend & Full-Stack Developer) Tj\n"
        b"/F1 12 Tf\n"
        b"0 -28 Td\n"
        b"(Email: amankrpes@gmail.com | GitHub: github.com/amankr45) Tj\n"
        b"0 -22 Td\n"
        b"(Skills: Python, FastAPI, Java, Spring Boot, React, PostgreSQL, Docker) Tj\n"
        b"ET\n"
    )
    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        f"4 0 obj\n<< /Length {len(stream)} >>\nstream\n".encode("ascii")
        + stream
        + b"endstream\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_offset = len(pdf)
    pdf.extend(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("ascii"))

    pdf.extend(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_offset}\n%%EOF\n"
        ).encode("ascii")
    )
    return bytes(pdf)


def ensure_default_resume_asset() -> None:
    """
    Ensure the seeded resume PDF exists under uploads/resumes.
    """

    RESUME_DIRECTORY.mkdir(parents=True, exist_ok=True)
    resume_path = RESUME_DIRECTORY / DEFAULT_RESUME_FILENAME
    if not resume_path.exists():
        resume_path.write_bytes(_build_minimal_resume_pdf())


def seed_personal_info(
    db: Session,
) -> None:
    """
    Seed default personal info.
    """

    ensure_default_resume_asset()

    repository = PersonalInfoRepository(db)

    if repository.get_profile() is not None:
        log_skip("Personal Info")
        return

    profile = PersonalInfo(
        name="Aman Kumar",
        tagline="CS Undergrad & Full-Stack Developer",
        hero_title="Crafting, Efficient, Code",
        hero_description="Computer Science undergraduate with a passion for building high-performance web applications and solving complex algorithmic challenges. Transforming logic into elegant, scalable solutions.",
        email="amankrpes@gmail.com",
        github="https://github.com/amankr45",
        linkedin="https://linkedin.com/in/aman-kumar-nistcse",
        location="India",
        resume_url=DEFAULT_RESUME_URL,
        status="OPEN_TO_WORK",
    )

    repository.save(profile)

    log_success(
        "personal info",
        1,
    )
