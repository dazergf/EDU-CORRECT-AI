"""ExamGrade CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import ExamGrade, Submission
from backend.database.schemas import ExamGradeCreate, ExamGradeRead

router = APIRouter(prefix="/exam-grades", tags=["exam-grades"])


@router.post("/", response_model=ExamGradeRead, status_code=status.HTTP_201_CREATED)
def create_exam_grade(payload: ExamGradeCreate, db: Session = Depends(get_db)) -> ExamGrade:
    submission = db.get(Submission, payload.submission_id)
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    if submission.grade is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Grade already exists")
    grade = ExamGrade(
        score=payload.score,
        status=payload.status,
        validated_at=payload.validated_at,
        submission_id=payload.submission_id,
    )
    db.add(grade)
    db.commit()
    db.refresh(grade)
    return grade


@router.get("/", response_model=list[ExamGradeRead])
def list_exam_grades(db: Session = Depends(get_db)) -> list[ExamGrade]:
    return list(db.scalars(select(ExamGrade)).all())


@router.get("/{grade_id}", response_model=ExamGradeRead)
def get_exam_grade(grade_id: uuid.UUID, db: Session = Depends(get_db)) -> ExamGrade:
    grade = db.get(ExamGrade, grade_id)
    if grade is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam grade not found")
    return grade


@router.patch("/{grade_id}", response_model=ExamGradeRead)
def update_exam_grade(
    grade_id: uuid.UUID, payload: ExamGradeCreate, db: Session = Depends(get_db)
) -> ExamGrade:
    grade = db.get(ExamGrade, grade_id)
    if grade is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam grade not found")
    submission = db.get(Submission, payload.submission_id)
    if submission is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Submission not found")
    grade.score = payload.score
    grade.status = payload.status
    grade.validated_at = payload.validated_at
    grade.submission_id = payload.submission_id
    db.commit()
    db.refresh(grade)
    return grade


@router.delete("/{grade_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam_grade(grade_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    grade = db.get(ExamGrade, grade_id)
    if grade is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam grade not found")
    db.delete(grade)
    db.commit()
