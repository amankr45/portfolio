"""
Generic Base Repository

Provides common CRUD operations for all repositories.
"""

from collections.abc import Sequence
from typing import Generic, TypeVar

from sqlalchemy import delete, select
from sqlalchemy.orm import Session
from sqlalchemy.sql.base import ExecutableOption

from app.db.base import Base

T = TypeVar(
    "T",
    bound=Base,
)


class BaseRepository(
    Generic[T],
):
    """
    Generic repository providing common CRUD operations.
    """

    def __init__(
        self,
        db: Session,
        model: type[T],
        load_options: Sequence[ExecutableOption] | None = None,
    ):
        self.db: Session = db
        self.model: type[T] = model
        self.load_options: tuple[ExecutableOption, ...] = tuple(
            load_options or (),
        )

    def save(
        self,
        entity: T,
    ) -> T:
        """
        Save a new entity.
        """

        self.db.add(entity)
        self.db.flush()
        self.db.commit()
        self.db.refresh(entity)

        return entity

    def find_by_id(
        self,
        entity_id: int,
    ) -> T | None:
        """
        Find entity by primary key.
        """

        stmt = (
            select(self.model)
            .where(
                self.model.id == entity_id,
            )
        )

        if self.load_options:
            stmt = stmt.options(
                *self.load_options,
            )

        return self.db.execute(
            stmt,
        ).scalar_one_or_none()

    def find_all(
        self,
    ) -> list[T]:
        """
        Return all entities.
        """

        stmt = select(
            self.model,
        )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )

    def count(self) -> int:
        """
        Return total number of records for the model.
        """

        from sqlalchemy import func, select

        stmt = select(func.count()).select_from(self.model)

        return int(self.db.execute(stmt).scalar_one())

    def update(
        self,
        entity: T,
    ) -> T:
        """
        Update an entity.
        """

        self.db.flush()
        self.db.commit()
        self.db.refresh(entity)

        return entity

    def delete(
        self,
        entity: T,
    ) -> None:
        """
        Delete an entity.
        """

        self.db.delete(entity)
        self.db.commit()

    def delete_by_id(
        self,
        entity_id: int,
    ) -> bool:
        """
        Delete an entity by primary key without loading it.
        """

        stmt = (
            delete(self.model)
            .where(
                self.model.id == entity_id,
            )
        )

        result = self.db.execute(stmt)
        self.db.commit()

        return (result.rowcount or 0) > 0


class OrderedRepository(
    BaseRepository[T],
):
    """
    Repository for models ordered by display_order.
    """

    def find_all_ordered(
        self,
    ) -> list[T]:
        """
        Return all entities ordered by display order.
        """

        stmt = (
            select(self.model)
            .order_by(
                self.model.display_order,
            )
        )

        if self.load_options:
            stmt = stmt.options(
                *self.load_options,
            )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )


class FeaturedRepository(
    OrderedRepository[T],
):
    """
    Repository for ordered models with a featured flag.
    """

    def find_featured(
        self,
    ) -> list[T]:
        """
        Return featured entities ordered by display order.
        """

        stmt = (
            select(self.model)
            .where(
                self.model.featured.is_(True),
            )
            .order_by(
                self.model.display_order,
            )
        )

        if self.load_options:
            stmt = stmt.options(
                *self.load_options,
            )

        return list(
            self.db.execute(
                stmt,
            ).scalars().all()
        )