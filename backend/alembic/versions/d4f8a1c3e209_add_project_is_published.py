"""add project is_published column

Revision ID: d4f8a1c3e209
Revises: a7c4e21b90f1
Create Date: 2026-12-25 10:50:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd4f8a1c3e209'
down_revision: Union[str, Sequence[str], None] = 'a7c4e21b90f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add is_published column to projects table with server default true."""
    op.add_column(
        'projects',
        sa.Column(
            'is_published',
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
    )
    op.create_index(
        op.f('ix_projects_is_published'),
        'projects',
        ['is_published'],
        unique=False,
    )


def downgrade() -> None:
    """Remove is_published column from projects table."""
    op.drop_index(op.f('ix_projects_is_published'), table_name='projects')
    op.drop_column('projects', 'is_published')
