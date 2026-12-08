"""Question CRUD routes."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.database.config import get_db
from backend.database.models import Exam, Question
from backend.database.schemas import QuestionCreate, QuestionRead

router = APIRouter(prefix="/questions", tags=["questions"])


@router.post("/", response_model=QuestionRead, status_code=status.HTTP_201_CREATED)
def create_question(payload: QuestionCreate, db: Session = Depends(get_db)) -> Question:
    if db.get(Exam, payload.exam_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    question = Question(
        statement=payload.statement,
        max_score=payload.max_score,
        exam_id=payload.exam_id,
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.get("/", response_model=list[QuestionRead])
def list_questions(exam_id: uuid.UUID | None = None, db: Session = Depends(get_db)) -> list[Question]:
    stmt = select(Question)
    if exam_id is not None:
        stmt = stmt.where(Question.exam_id == exam_id)
    return list(db.scalars(stmt).all())


@router.get("/{question_id}", response_model=QuestionRead)
def get_question(question_id: uuid.UUID, db: Session = Depends(get_db)) -> Question:
    question = db.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    return question


@router.patch("/{question_id}", response_model=QuestionRead)
def update_question(question_id: uuid.UUID, payload: QuestionCreate, db: Session = Depends(get_db)) -> Question:
    question = db.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    if db.get(Exam, payload.exam_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exam not found")
    question.statement = payload.statement
    question.max_score = payload.max_score
    question.exam_id = payload.exam_id
    db.commit()
    db.refresh(question)
    return question


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(question_id: uuid.UUID, db: Session = Depends(get_db)) -> None:
    question = db.get(Question, question_id)
    if question is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found")
    db.delete(question)
    db.commit()
