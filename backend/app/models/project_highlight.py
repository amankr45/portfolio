"""
Project Highlight Model

Stores project highlights.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from sqlalchemy import (
    ForeignKey,
    String,
)
from sqlalchemy.orm import (
    Mapped,
    mapped_column,
    relationship,
)

from app.db.base import Base

if TYPE_CHECKING:
    from app.models.project import Project


class ProjectHighlight(Base):
    """
    Project highlights table.
    """

    __tablename__ = "project_highlights"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    highlight: Mapped[str] = mapped_column(
        String(500),
        nullable=False,
    )

    project_id: Mapped[int] = mapped_column(
        ForeignKey(
            "projects.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    project: Mapped[Project] = relationship(
        back_populates="highlights",
        lazy="selectin",
    )
