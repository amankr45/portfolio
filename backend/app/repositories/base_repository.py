"""
Generic Base Repository

Provides common CRUD operations for all repositories.
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import Base


class BaseRepository[T: Base]:
    """
    Generic repository providing common CRUD operations.
    """

    def __init__(
        self,
        db: Session,
        model: type[T],
    ):
        self.db: Session = db
        self.model: type[T] = model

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