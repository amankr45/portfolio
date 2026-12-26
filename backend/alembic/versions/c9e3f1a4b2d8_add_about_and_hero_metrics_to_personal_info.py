"""add about and hero metrics columns to personal_info

Revision ID: c9e3f1a4b2d8
Revises: a7c4e21b90f1
Create Date: 2026-12-25 11:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c9e3f1a4b2d8'
down_revision: Union[str, Sequence[str], None] = 'a7c4e21b90f1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add nullable about_bio, about_highlights, and hero_metrics columns to personal_info."""
    op.add_column(
        'personal_info',
        sa.Column('about_bio', sa.Text(), nullable=True),
    )
    op.add_column(
        'personal_info',
        sa.Column('about_highlights', sa.JSON(), nullable=True),
    )
    op.add_column(
        'personal_info',
        sa.Column('hero_metrics', sa.JSON(), nullable=True),
    )


def downgrade() -> None:
    """Remove about_bio, about_highlights, and hero_metrics columns from personal_info."""
    op.drop_column('personal_info', 'hero_metrics')
    op.drop_column('personal_info', 'about_highlights')
    op.drop_column('personal_info', 'about_bio')
