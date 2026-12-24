"""
Education Model

Stores education details.
"""

from datetime import date

from sqlalchemy import (
    Boolean,
    Date,
    String,
    Text,
)
from sqlalchemy.orm import (
    Mapped,
    mapped_column,
)

from app.db.base import Base


class Education(Base):
    """
    Education table.
    """

    __tablename__ = "educations"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    institution_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
    )

    degree: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    field_of_study: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    location: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    start_date: Mapped[date] = mapped_column(
        Date,
        nullable=False,
    )

    end_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    currently_studying: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
    )

    grade: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
    )

    description: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    institution_logo: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    display_order: Mapped[int] = mapped_column(
        default=0,
        nullable=False,
        index=True,
    )
