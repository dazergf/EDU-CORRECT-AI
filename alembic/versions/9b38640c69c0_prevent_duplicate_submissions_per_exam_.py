"""prevent duplicate submissions per exam and student

Revision ID: 9b38640c69c0
Revises: a4c7e921d8b6
Create Date: 2026-12-07 11:52:53.914088

"""
from collections.abc import Sequence

from alembic import op

# revision identifiers, used by Alembic.
revision: str = '9b38640c69c0'
down_revision: str | Sequence[str] | None = 'a4c7e921d8b6'
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    # Remove pre-existing duplicate submissions before enforcing uniqueness.
    # Keep one submission per (exam_id, student_id) pair (the one with the
    # smallest id) and drop any dependent grades for the removed rows.
    op.execute(
        """
        DELETE FROM exam_grades
        WHERE CAST(submission_id AS TEXT) IN (
            SELECT CAST(id AS TEXT) FROM submissions
            WHERE CAST(id AS TEXT) NOT IN (
                SELECT MIN(CAST(id AS TEXT)) FROM submissions GROUP BY exam_id, student_id
            )
        )
        """
    )
    op.execute(
        """
        DELETE FROM submissions
        WHERE CAST(id AS TEXT) NOT IN (
            SELECT MIN(CAST(id AS TEXT)) FROM submissions GROUP BY exam_id, student_id
        )
        """
    )
    with op.batch_alter_table("submissions") as batch_op:
        batch_op.create_unique_constraint(
            "uq_submission_exam_student", ["exam_id", "student_id"]
        )


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table("submissions") as batch_op:
        batch_op.drop_constraint("uq_submission_exam_student", type_="unique")