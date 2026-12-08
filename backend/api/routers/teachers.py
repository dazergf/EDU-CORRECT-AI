"""Teacher CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Institution, Teacher
from backend.database.schemas import TeacherCreate, TeacherRead

router = APIRouter(prefix="/teachers", tags=["teachers"])


@router.post("/", response_model=TeacherRead, status_code=status.HTTP_201_CREATED)
def create_teacher(payload: TeacherCreate, db: Session = Depends(get_db)) -> Teacher:
    institution = db.get(Institution, payload.institution_id)
    if institution is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    teacher = Teacher(
        full_name=payload.full_name,
        email=payload.email,
        institution_id=payload.institution_id,
        staff_no=payload.staff_no,
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)
    return teacher


@router.get("/", response_model=list[TeacherRead])
def list_teachers(db: Session = Depends(get_db)) -> list[Teacher]:
    return list(db.scalars(select(Teacher)).all())


@router.get("/{teacher_id}", response_model=TeacherRead)
def get_teacher(teacher_id: uuid.UUID, db: Session = Depends(get_db)) -> Teacher:
    teacher = db.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    return teacher


@router.patch("/{teacher_id}", response_model=TeacherRead)
def update_teacher(
    teacher_id: uuid.UUID, payload: TeacherCreate, db: Session = Depends(get_db)
) -> Teacher:
    teacher = db.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    if payload.institution_id is not None:
        institution = db.get(Institution, payload.institution_id)
        if institution is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
        teacher.institution_id = payload.institution_id
    teacher.full_name = payload.full_name
    teacher.email = payload.email
    teacher.staff_no = payload.staff_no or ""
    db.commit()
    db.refresh(teacher)
    return teacher


@router.delete("/{teacher_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_teacher(teacher_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    teacher = db.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Teacher not found")
    db.delete(teacher)
    db.commit()
