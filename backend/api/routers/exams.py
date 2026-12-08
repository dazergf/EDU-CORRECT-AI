"""Exam CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.auth.dependencies import get_current_user_optional
from backend.database.config import get_db
from backend.database.models import CorrectionGuide, Exam, Institution, Subject, Teacher
from backend.database.schemas import ExamCreate, ExamRead

router = APIRouter(prefix="/exams", tags=["exams"])


def _validate_exam_refs(payload: ExamCreate, db: Session) -> None:
    if db.get(Institution, payload.institution_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    if payload.teacher_id is not None and db.get(Teacher, payload.teacher_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    if db.get(Subject, payload.subject_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    if db.get(CorrectionGuide, payload.correction_guide_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Correction guide not found")


@router.post("/", response_model=ExamRead, status_code=status.HTTP_201_CREATED)
def create_exam(
    payload: ExamCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user_optional),
) -> Exam:
    if current_user is not None and current_user.type == "teacher" and str(payload.teacher_id) != str(current_user.id):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Teachers may only create exams for themselves")
    _validate_exam_refs(payload, db)
    exam = Exam(
        title=payload.title,
        date=payload.date,
        total_marks=payload.total_marks,
        question_file=payload.question_file,
        status=payload.status,
        institution_id=payload.institution_id,
        teacher_id=payload.teacher_id,
        subject_id=payload.subject_id,
        correction_guide_id=payload.correction_guide_id,
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return exam


@router.get("/", response_model=list[ExamRead])
def list_exams(db: Session = Depends(get_db)) -> list[Exam]:
    return list(db.scalars(select(Exam)).all())


@router.get("/{exam_id}", response_model=ExamRead)
def get_exam(exam_id: uuid.UUID, db: Session = Depends(get_db)) -> Exam:
    exam = db.get(Exam, exam_id)
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    return exam


@router.patch("/{exam_id}", response_model=ExamRead)
def update_exam(exam_id: uuid.UUID, payload: ExamCreate, db: Session = Depends(get_db)) -> Exam:
    exam = db.get(Exam, exam_id)
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    _validate_exam_refs(payload, db)
    exam.title = payload.title
    exam.date = payload.date
    exam.total_marks = payload.total_marks
    exam.question_file = payload.question_file
    exam.status = payload.status
    exam.institution_id = payload.institution_id
    exam.teacher_id = payload.teacher_id
    exam.subject_id = payload.subject_id
    exam.correction_guide_id = payload.correction_guide_id
    db.commit()
    db.refresh(exam)
    return exam


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(exam_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    exam = db.get(Exam, exam_id)
    if exam is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    db.delete(exam)
    db.commit()
