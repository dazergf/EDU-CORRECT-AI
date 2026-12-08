"""Correction workflow routes."""

from __future__ import annotations

import logging
import uuid
from decimal import Decimal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.ai.factory import get_ai_provider
from backend.database.config import get_db
from backend.database.models import ExamGrade, GradeStatus, Submission, SubmissionStatus
from backend.database.schemas import ExamGradeRead
from backend.scoring.rules import can_reject, can_validate
from backend.services.correction_service import (
    CorrectionServiceError,
    analyze_reference,
    correct_submission,
    reject_grade,
    validate_grade,
)

logger = logging.getLogger(__name__)

router = APIRouter(tags=["correction"])


@router.post("/correction-guides/{guide_id}/analyze-reference", status_code=status.HTTP_200_OK)
def analyze_correction_reference(
    guide_id: uuid.UUID,
    document_uri: str = Query(...),
    force: bool = Query(False),
    db: Session = Depends(get_db),
) -> dict:
    try:
        guide = analyze_reference(db, str(guide_id), document_uri, get_ai_provider(), force=force)
    except CorrectionServiceError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return {"id": str(guide.id), "reference_ready": guide.reference_json is not None}


@router.post("/submissions/{submission_id}/correct", status_code=status.HTTP_202_ACCEPTED)
def correct_submission_endpoint(
    submission_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> dict:
    def run_correction() -> None:
        from backend.database.config import SessionLocal

        session = SessionLocal()
        try:
            correct_submission(session, str(submission_id), get_ai_provider())
        except Exception:
            logger.exception("Background correction failed for %s", submission_id)
            # The provider could not even be created (bad configuration).
            # Do not leave the submission stuck in PROCESSING.
            submission = session.get(Submission, submission_id)
            if submission is not None and submission.status == SubmissionStatus.PROCESSING:
                submission.status = SubmissionStatus.FAILED
                session.commit()
        finally:
            session.close()

    background_tasks.add_task(run_correction)
    return {"submission_id": str(submission_id), "status": "scheduled"}


@router.post("/exam-grades/{grade_id}/validate", response_model=ExamGradeRead)
def validate_exam_grade(
    grade_id: uuid.UUID,
    score: float | None = Query(None),
    db: Session = Depends(get_db),
) -> ExamGrade:
    grade = db.get(ExamGrade, grade_id)
    if grade is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam grade not found")
    if not can_validate(grade.status):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Grade cannot be validated")


    try:
        updated = validate_grade(
            db,
            str(grade_id),
            score=Decimal(str(score)) if score is not None else None,
            status=GradeStatus.VALIDATED,
        )
    except CorrectionServiceError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return updated


@router.post("/exam-grades/{grade_id}/reject", response_model=ExamGradeRead)
def reject_exam_grade(grade_id: uuid.UUID, db: Session = Depends(get_db)) -> ExamGrade:
    grade = db.get(ExamGrade, grade_id)
    if grade is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam grade not found")
    if not can_reject(grade.status):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Grade cannot be rejected")
    try:
        return reject_grade(db, str(grade_id))
    except CorrectionServiceError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
