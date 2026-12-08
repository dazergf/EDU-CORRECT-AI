"""Submission CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Exam, Student, Submission
from backend.database.schemas import SubmissionCreate, SubmissionRead

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.post("/", response_model=SubmissionRead, status_code=status.HTTP_201_CREATED)
def create_submission(payload: SubmissionCreate, db: Session = Depends(get_db)) -> Submission:
    if db.get(Exam, payload.exam_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    if db.get(Student, payload.student_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    existing_submission = db.scalar(
        select(Submission.id).where(
            Submission.exam_id == payload.exam_id,
            Submission.student_id == payload.student_id,
        )
    )
    if existing_submission is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Submission already exists",
        )
    submission = Submission(
        document_uri=payload.document_uri,
        status=payload.status,
        exam_id=payload.exam_id,
        student_id=payload.student_id,
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    return submission


@router.get("/", response_model=list[SubmissionRead])
def list_submissions(
    exam_id: uuid.UUID | None = None, student_id: uuid.UUID | None = None, db: Session = Depends(get_db)
) -> list[Submission]:
    stmt = select(Submission)
    if exam_id is not None:
        stmt = stmt.where(Submission.exam_id == exam_id)
    if student_id is not None:
        stmt = stmt.where(Submission.student_id == student_id)
    return list(db.scalars(stmt).all())


@router.get("/{submission_id}", response_model=SubmissionRead)
def get_submission(submission_id: uuid.UUID, db: Session = Depends(get_db)) -> Submission:
    submission = db.get(Submission, submission_id)
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    return submission


@router.patch("/{submission_id}", response_model=SubmissionRead)
def update_submission(
    submission_id: uuid.UUID, payload: SubmissionCreate, db: Session = Depends(get_db)
) -> Submission:
    submission = db.get(Submission, submission_id)
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    if db.get(Exam, payload.exam_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    if db.get(Student, payload.student_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    existing_submission = db.scalar(
        select(Submission.id).where(
            Submission.exam_id == payload.exam_id,
            Submission.student_id == payload.student_id,
            Submission.id != submission.id,
        )
    )
    if existing_submission is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Submission already exists",
        )
    submission.document_uri = payload.document_uri
    submission.status = payload.status
    submission.exam_id = payload.exam_id
    submission.student_id = payload.student_id
    db.commit()
    db.refresh(submission)
    return submission


@router.delete("/{submission_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_submission(submission_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    submission = db.get(Submission, submission_id)
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    db.delete(submission)
    db.commit()
