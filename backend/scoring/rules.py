"""Business rules for grade validation and publication."""

from __future__ import annotations

from backend.database.models import GradeStatus


def can_publish(status: GradeStatus) -> bool:
    return status == GradeStatus.VALIDATED


def can_reject(status: GradeStatus) -> bool:
    return status in {GradeStatus.AI_PROPOSED, GradeStatus.UNDER_REVIEW}


def can_validate(status: GradeStatus) -> bool:
    return status in {GradeStatus.AI_PROPOSED, GradeStatus.UNDER_REVIEW}
