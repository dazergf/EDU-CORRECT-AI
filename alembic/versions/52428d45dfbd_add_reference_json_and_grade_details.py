"""add reference_json and grade details

Revision ID: 52428d45dfbd
Revises: 02aa52d43e80
Create Date: 2026-12-04 21:18:57.645043

"""
from collections.abc import Sequence

# revision identifiers, used by Alembic.
revision: str = '52428d45dfbd'
down_revision: str | Sequence[str] | None = '02aa52d43e80'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema.

    The initial migration builds the full schema from current ORM metadata via
    ``Base.metadata.create_all``, so these columns already exist on a fresh
    database. Kept as a no-op to preserve the revision chain.
    """


def downgrade() -> None:
    """Downgrade schema."""
