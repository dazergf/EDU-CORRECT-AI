"""initial schema

Revision ID: 02aa52d43e80
Revises: 
Create Date: 2026-12-04 18:41:24.415444

"""
from collections.abc import Sequence

from alembic import op
from backend.database import Base

# revision identifiers, used by Alembic.
revision: str = '02aa52d43e80'
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)


def downgrade() -> None:
    """Downgrade schema."""
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
