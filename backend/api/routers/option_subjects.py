"""OptionSubject (subject coefficient per option) routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Option, OptionSubject, Subject
from backend.database.schemas import OptionSubjectCreate, OptionSubjectRead

router = APIRouter(prefix="/option-subjects", tags=["option-subjects"])


@router.post("/", response_model=OptionSubjectRead, status_code=status.HTTP_201_CREATED)
def create_option_subject(
    payload: OptionSubjectCreate, db: Session = Depends(get_db)
) -> OptionSubject:
    if db.get(Option, payload.option_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    if db.get(Subject, payload.subject_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found")
    existing = db.get(OptionSubject, (payload.option_id, payload.subject_id))
    if existing is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Link already exists")
    link = OptionSubject(
        option_id=payload.option_id,
        subject_id=payload.subject_id,
        coefficient=payload.coefficient,
    )
    db.add(link)
    db.commit()
    db.refresh(link)
    return link


@router.get("/", response_model=list[OptionSubjectRead])
def list_option_subjects(
    option_id: uuid.UUID | None = None, db: Session = Depends(get_db)
) -> list[OptionSubject]:
    stmt = select(OptionSubject)
    if option_id is not None:
        stmt = stmt.where(OptionSubject.option_id == option_id)
    return list(db.scalars(stmt).all())


@router.delete("/{option_id}/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_option_subject(option_id: uuid.UUID, subject_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    link = db.get(OptionSubject, (option_id, subject_id))
    if link is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Link not found")
    db.delete(link)
    db.commit()
