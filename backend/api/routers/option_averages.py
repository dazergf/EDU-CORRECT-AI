"""OptionAverage CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Option, OptionAverage, Student
from backend.database.schemas import OptionAverageCreate, OptionAverageRead

router = APIRouter(prefix="/option-averages", tags=["option-averages"])


@router.post("/", response_model=OptionAverageRead, status_code=status.HTTP_201_CREATED)
def create_option_average(
    payload: OptionAverageCreate, db: Session = Depends(get_db)
) -> OptionAverage:
    if db.get(Student, payload.student_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found")
    if db.get(Option, payload.option_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    obj = OptionAverage(
        period=payload.period,
        average=payload.average,
        student_id=payload.student_id,
        option_id=payload.option_id,
    )
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/", response_model=list[OptionAverageRead])
def list_option_averages(db: Session = Depends(get_db)) -> list[OptionAverage]:
    return list(db.scalars(select(OptionAverage)).all())


@router.delete("/{average_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_option_average(average_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    obj = db.get(OptionAverage, average_id)
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option average not found")
    db.delete(obj)
    db.commit()
