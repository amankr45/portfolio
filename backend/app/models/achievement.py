"""
Achievement Model

Stores personal and professional achievements.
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


class Achievement(Base):
    """
    Achievement table.
    """

    __tablename__ = "achievements"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    issuer: Mapped[str | None] = mapped_column(
        String(200),
        nullable=True,
    )

    achievement_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True,
    )

    image_url: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    featured: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
    )

    display_order: Mapped[int] = mapped_column(
        default=0,
        nullable=False,
        index=True,
    )
