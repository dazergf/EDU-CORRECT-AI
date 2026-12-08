"""add exam question file

Revision ID: a4c7e921d8b6
Revises: 47df65b37582
Create Date: 2026-12-05 08:10:00.000000

"""
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a4c7e921d8b6"
down_revision: str | Sequence[str] | None = "47df65b37582"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("exams", sa.Column("question_file", sa.String(length=512), nullable=True))


def downgrade() -> None:
    op.drop_column("exams", "question_file")
