"""Authentication routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.auth.dependencies import get_current_user
from backend.auth.security import create_access_token, hash_password, verify_password
from backend.database.config import get_db
from backend.database.models import Admin, Institution, Option, Student, Teacher, User
from backend.database.schemas import (
    AdminCreate,
    AdminRead,
    StudentCreate,
    StudentRead,
    TeacherCreate,
    TeacherRead,
    UserRead,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register/teacher", response_model=TeacherRead, status_code=status.HTTP_201_CREATED)
def register_teacher(payload: TeacherCreate, db: Session = Depends(get_db)) -> Teacher:
    if not payload.password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password is required")

    institution_id = payload.institution_id
    if institution_id is None:
        institution = Institution(name=payload.institution_name or "Institution par défaut", logo_url=payload.institution_logo_url)
        db.add(institution)
        db.commit()
        db.refresh(institution)
        institution_id = institution.id
    elif db.get(Institution, institution_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")

    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    teacher = Teacher(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        institution_id=institution_id,
        staff_no=payload.staff_no or "",
    )
    db.add(teacher)
    db.commit()
    db.refresh(teacher)
    return teacher


@router.post("/register/admin", response_model=AdminRead, status_code=status.HTTP_201_CREATED)
def register_admin(payload: AdminCreate, db: Session = Depends(get_db)) -> Admin:
    if not payload.password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password is required")
    if db.get(Institution, payload.institution_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    admin = Admin(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        institution_id=payload.institution_id,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


@router.post("/register/student", response_model=StudentRead, status_code=status.HTTP_201_CREATED)
def register_student(payload: StudentCreate, db: Session = Depends(get_db)) -> Student:
    if not payload.password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password is required")

    institution_id = payload.institution_id
    if institution_id is None:
        institution = Institution(name=payload.institution_name or "Institution par défaut", logo_url=payload.institution_logo_url)
        db.add(institution)
        db.commit()
        db.refresh(institution)
        institution_id = institution.id
    elif db.get(Institution, institution_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Institution not found")

    if db.get(Option, payload.option_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Option not found")
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")

    student = Student(
        full_name=payload.full_name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        institution_id=institution_id,
        registration_no=payload.registration_no,
        option_id=payload.option_id,
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


@router.post("/login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)) -> dict:
    user = db.scalar(select(User).where(User.email == form_data.username))
    if user is None or not verify_password(form_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user")
    token = create_access_token(str(user.id), user.type)
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=UserRead)
def me(current_user: User = Depends(get_current_user)) -> User:
    return current_user
