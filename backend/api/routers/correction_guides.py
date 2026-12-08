"""CorrectionGuide CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import CorrectionGuide
from backend.database.schemas import CorrectionGuideCreate, CorrectionGuideRead

router = APIRouter(prefix="/correction-guides", tags=["correction-guides"])


@router.post("/", response_model=CorrectionGuideRead, status_code=status.HTTP_201_CREATED)
def create_correction_guide(
    payload: CorrectionGuideCreate, db: Session = Depends(get_db)
) -> CorrectionGuide:
    guide = CorrectionGuide(
        version=payload.version,
        instructions=payload.instructions,
        rubric=payload.rubric,
        correction_file=payload.correction_file,
    )
    db.add(guide)
    db.commit()
    db.refresh(guide)
    return guide


@router.get("/", response_model=list[CorrectionGuideRead])
def list_correction_guides(db: Session = Depends(get_db)) -> list[CorrectionGuide]:
    return list(db.scalars(select(CorrectionGuide)).all())


@router.get("/{guide_id}", response_model=CorrectionGuideRead)
def get_correction_guide(guide_id: uuid.UUID, db: Session = Depends(get_db)) -> CorrectionGuide:
    guide = db.get(CorrectionGuide, guide_id)
    if guide is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Correction guide not found")
    return guide


@router.patch("/{guide_id}", response_model=CorrectionGuideRead)
def update_correction_guide(
    guide_id: uuid.UUID, payload: CorrectionGuideCreate, db: Session = Depends(get_db)
) -> CorrectionGuide:
    guide = db.get(CorrectionGuide, guide_id)
    if guide is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Correction guide not found")
    guide.version = payload.version
    guide.instructions = payload.instructions
    guide.rubric = payload.rubric
    guide.correction_file = payload.correction_file
    db.commit()
    db.refresh(guide)
    return guide


@router.delete("/{guide_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_correction_guide(guide_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    guide = db.get(CorrectionGuide, guide_id)
    if guide is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Correction guide not found")
    db.delete(guide)
    db.commit()
