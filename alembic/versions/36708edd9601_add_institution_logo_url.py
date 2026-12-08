"""add institution logo_url

Revision ID: 36708edd9601
Revises: 62479bccbf26
Create Date: 2026-12-05 00:23:56.573499

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '36708edd9601'
down_revision: str | Sequence[str] | None = '62479bccbf26'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("ALTER TABLE institutions ADD COLUMN IF NOT EXISTS logo_url VARCHAR(512)")


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("ALTER TABLE institutions DROP COLUMN IF EXISTS logo_url")
