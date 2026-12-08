"""add auth and groups

Revision ID: 62479bccbf26
Revises: 52428d45dfbd
Create Date: 2026-12-04 21:37:41.109233

"""
from collections.abc import Sequence

# revision identifiers, used by Alembic.
revision: str = '62479bccbf26'
down_revision: str | Sequence[str] | None = '52428d45dfbd'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema.

    The initial migration builds the full schema from current ORM metadata via
    ``Base.metadata.create_all``, so these tables/columns already exist on a
    fresh database. Kept as a no-op to preserve the revision chain.
    """


def downgrade() -> None:
    """Downgrade schema."""
