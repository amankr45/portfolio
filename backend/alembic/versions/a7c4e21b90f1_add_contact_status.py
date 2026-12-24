"""add contact status column

Revision ID: a7c4e21b90f1
Revises: 3b214930a69d
Create Date: 2026-12-23 11:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a7c4e21b90f1'
down_revision: Union[str, Sequence[str], None] = '3b214930a69d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add status column to contacts table."""
    op.add_column(
        'contacts',
        sa.Column(
            'status',
            sa.String(length=20),
            nullable=False,
            server_default='unread',
        ),
    )
    op.create_index(op.f('ix_contacts_status'), 'contacts', ['status'], unique=False)


def downgrade() -> None:
    """Remove status column from contacts table."""
    op.drop_index(op.f('ix_contacts_status'), table_name='contacts')
    op.drop_column('contacts', 'status')
