"""Option CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Option
from backend.database.schemas import OptionCreate, OptionRead

router = APIRouter(prefix="/options", tags=["options"])


@router.post("/", response_model=OptionRead, status_code=status.HTTP_201_CREATED)
def create_option(payload: OptionCreate, db: Session = Depends(get_db)) -> Option:
    option = Option(name=payload.name, code=payload.code)
    db.add(option)
    db.commit()
    db.refresh(option)
    return option


@router.get("/", response_model=list[OptionRead])
def list_options(db: Session = Depends(get_db)) -> list[Option]:
    return list(db.scalars(select(Option)).all())


@router.get("/{option_id}", response_model=OptionRead)
def get_option(option_id: uuid.UUID, db: Session = Depends(get_db)) -> Option:
    option = db.get(Option, option_id)
    if option is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    return option


@router.patch("/{option_id}", response_model=OptionRead)
def update_option(option_id: uuid.UUID, payload: OptionCreate, db: Session = Depends(get_db)) -> Option:
    option = db.get(Option, option_id)
    if option is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    option.name = payload.name
    option.code = payload.code
    db.commit()
    db.refresh(option)
    return option


@router.delete("/{option_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_option(option_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    option = db.get(Option, option_id)
    if option is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    if option.students:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Impossible de supprimer une filière contenant des étudiants.",
        )
    # Remove subject associations before deleting the option.
    for link in list(option.subject_links):
        db.delete(link)
    db.delete(option)
    db.commit()
