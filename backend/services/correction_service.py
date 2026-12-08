"""Correction orchestration service."""

from __future__ import annotations

import logging
import uuid
from datetime import UTC
from decimal import Decimal

from sqlalchemy.orm import Session

from backend.ai.provider import AIProvider
from backend.ai.schemas import CorrectionReference, ExamCorrectionResult
from backend.database.models import (
    CorrectionGuide,
    Exam,
    ExamGrade,
    GradeStatus,
    Submission,
    SubmissionStatus,
)
from backend.scoring.engine import validate_and_score

logger = logging.getLogger(__name__)


class CorrectionServiceError(Exception):
    pass


def analyze_reference(
    db: Session,
    correction_guide_id: str,
    document_uri: str,
    provider: AIProvider,
    force: bool = False,
) -> CorrectionGuide:
    guide = db.get(CorrectionGuide, uuid.UUID(correction_guide_id))
    if guide is None:
        raise CorrectionServiceError("Correction guide not found")
    if guide.reference_json is not None and not force:
        raise CorrectionServiceError("Reference has already been analyzed")

    reference = provider.analyze_reference(document_uri, guide.instructions)
    if not isinstance(reference, CorrectionReference):
        raise CorrectionServiceError("Invalid AI reference output")

    guide.reference_json = reference.model_dump()
    db.commit()
    db.refresh(guide)
    return guide


def correct_submission(
    db: Session,
    submission_id: str,
    provider: AIProvider,
) -> ExamGrade:
    submission = db.get(Submission, uuid.UUID(submission_id))
    if submission is None:
        raise CorrectionServiceError("Submission not found")

    exam = db.get(Exam, submission.exam_id)
    if exam is None:
        raise CorrectionServiceError("Exam not found")

    guide = db.get(CorrectionGuide, exam.correction_guide_id)
    if guide is None or guide.reference_json is None:
        raise CorrectionServiceError("Correction reference is not available")

    reference = CorrectionReference.model_validate(guide.reference_json)
    # Older references may not have stored the file pointer. It is needed to
    # send the official correction along with the student's copy.
    if not reference.reference_uri:
        reference.reference_uri = guide.correction_file
    reference.total_marks = float(exam.total_marks)

    submission.status = SubmissionStatus.PROCESSING
    db.commit()

    try:
        result: ExamCorrectionResult = provider.correct_submission(
            submission.document_uri, reference, guide.instructions
        )
        score, details = validate_and_score(result, float(exam.total_marks))
    except Exception as exc:
        logger.exception("Correction failed for submission %s", submission_id)
        submission.status = SubmissionStatus.FAILED
        db.commit()
        raise CorrectionServiceError(str(exc)) from exc

    if submission.grade is not None:
        grade = submission.grade
        grade.score = score
        grade.status = GradeStatus.AI_PROPOSED
        # A re-correction invalidates any previous teacher validation.
        grade.validated_at = None
        grade.details = details
    else:
        grade = ExamGrade(
            score=score,
            status=GradeStatus.AI_PROPOSED,
            submission_id=submission.id,
            details=details,
        )
        db.add(grade)

    submission.status = SubmissionStatus.GRADED
    db.commit()
    db.refresh(grade)
    return grade


def validate_grade(
    db: Session,
    grade_id: str,
    score: Decimal | None = None,
    status: GradeStatus = GradeStatus.VALIDATED,
) -> ExamGrade:
    grade = db.get(ExamGrade, uuid.UUID(grade_id))
    if grade is None:
        raise CorrectionServiceError("Exam grade not found")
    if score is not None:
        if score < 0 or score > grade.submission.exam.total_marks:
            raise CorrectionServiceError("Invalid score")
        grade.score = score
    grade.status = status
    from datetime import datetime

    if status == GradeStatus.VALIDATED:
        grade.validated_at = datetime.now(UTC)
    db.commit()
    db.refresh(grade)
    return grade


def reject_grade(db: Session, grade_id: str) -> ExamGrade:
    grade = db.get(ExamGrade, uuid.UUID(grade_id))
    if grade is None:
        raise CorrectionServiceError("Exam grade not found")
    grade.status = GradeStatus.REJECTED
    db.commit()
    db.refresh(grade)
    return grade
