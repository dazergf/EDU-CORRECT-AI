"""Average computation routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.schemas import OptionAverageRead, SubjectAverageRead
from backend.services.averages_service import (
    AverageServiceError,
    compute_option_average,
    compute_subject_average,
)

router = APIRouter(prefix="/averages", tags=["averages"])


@router.post("/subject", response_model=SubjectAverageRead)
def compute_subject(
    student_id: uuid.UUID = Query(...),
    subject_id: uuid.UUID = Query(...),
    period: str = Query(...),
    db: Session = Depends(get_db),
) -> object:
    try:
        return compute_subject_average(db, str(student_id), str(subject_id), period)
    except AverageServiceError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/option", response_model=OptionAverageRead)
def compute_option(
    student_id: uuid.UUID = Query(...),
    option_id: uuid.UUID = Query(...),
    period: str = Query(...),
    db: Session = Depends(get_db),
) -> object:
    try:
        return compute_option_average(db, str(student_id), str(option_id), period)
    except AverageServiceError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
