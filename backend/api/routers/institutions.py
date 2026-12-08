"""Institution CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Institution
from backend.database.schemas import InstitutionCreate, InstitutionRead

router = APIRouter(prefix="/institutions", tags=["institutions"])


@router.post("/", response_model=InstitutionRead, status_code=status.HTTP_201_CREATED)
def create_institution(payload: InstitutionCreate, db: Session = Depends(get_db)) -> Institution:
    institution = Institution(name=payload.name)
    db.add(institution)
    db.commit()
    db.refresh(institution)
    return institution


@router.get("/", response_model=list[InstitutionRead])
def list_institutions(db: Session = Depends(get_db)) -> list[Institution]:
    return list(db.scalars(select(Institution)).all())


@router.get("/{institution_id}", response_model=InstitutionRead)
def get_institution(institution_id: uuid.UUID, db: Session = Depends(get_db)) -> Institution:
    institution = db.get(Institution, institution_id)
    if institution is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    return institution


@router.patch("/{institution_id}", response_model=InstitutionRead)
def update_institution(
    institution_id: uuid.UUID, payload: InstitutionCreate, db: Session = Depends(get_db)
) -> Institution:
    institution = db.get(Institution, institution_id)
    if institution is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    institution.name = payload.name
    db.commit()
    db.refresh(institution)
    return institution


@router.delete("/{institution_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_institution(institution_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    institution = db.get(Institution, institution_id)
    if institution is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    db.delete(institution)
    db.commit()
