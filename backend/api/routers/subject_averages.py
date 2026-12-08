"""SubjectAverage CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Student, Subject, SubjectAverage
from backend.database.schemas import SubjectAverageCreate, SubjectAverageRead

router = APIRouter(prefix="/subject-averages", tags=["subject-averages"])


@router.post("/", response_model=SubjectAverageRead, status_code=status.HTTP_201_CREATED)
def create_subject_average(
    payload: SubjectAverageCreate, db: Session = Depends(get_db)
) -> SubjectAverage:
    if db.get(Student, payload.student_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    if db.get(Subject, payload.subject_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    obj = SubjectAverage(
        period=payload.period,
        average=payload.average,
        student_id=payload.student_id,
        subject_id=payload.subject_id,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/", response_model=list[SubjectAverageRead])
def list_subject_averages(db: Session = Depends(get_db)) -> list[SubjectAverage]:
    return list(db.scalars(select(SubjectAverage)).all())


@router.delete("/{average_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject_average(average_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    obj = db.get(SubjectAverage, average_id)
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject average not found")
    db.delete(obj)
    db.commit()
