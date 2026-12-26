"""
Personal Information Model

Stores the portfolio owner's personal information.
"""

from sqlalchemy import (
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import (
    Mapped,
    mapped_column,
)

from app.db.base import Base


class PersonalInfo(Base):
    """
    Personal information table.
    """

    __tablename__ = "personal_info"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    tagline: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    hero_title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    hero_description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        unique=True,
        index=True,
    )

    github: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    linkedin: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    location: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    resume_url: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
    )

    about_bio: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        default=None,
    )

    about_highlights: Mapped[list[dict[str, str]] | None] = mapped_column(
        JSON,
        nullable=True,
        default=None,
    )

    hero_metrics: Mapped[list[dict[str, str]] | None] = mapped_column(
        JSON,
        nullable=True,
        default=None,
    )