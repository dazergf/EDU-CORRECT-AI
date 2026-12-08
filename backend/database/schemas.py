"""Pydantic schemas for EDU-CORRECT-AI."""

from __future__ import annotations

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from .models import (
    ExamStatus,
    GradeStatus,
    SubmissionStatus,
)


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# Institution
class InstitutionCreate(BaseModel):
    name: str = Field(min_length=1, pattern=r".*\S.*")
    logo_url: str | None = None


class InstitutionRead(ORMModel):
    id: uuid.UUID
    name: str
    logo_url: str | None = None


# User / Teacher / Student
class UserCreate(BaseModel):
    full_name: str = Field(min_length=1, pattern=r".*\S.*")
    email: str = Field(min_length=3, pattern=r".*\S.*")
    password: str | None = Field(default=None, min_length=6, pattern=r".*\S.*")
    institution_id: uuid.UUID | None = None
    institution_name: str | None = Field(default=None, pattern=r".*\S.*")
    institution_logo_url: str | None = None


class UserRead(ORMModel):
    id: uuid.UUID
    full_name: str
    email: str
    institution_id: uuid.UUID
    type: str
    is_active: bool


class AdminCreate(UserCreate):
    pass


class AdminRead(UserRead):
    pass


class TeacherCreate(UserCreate):
    staff_no: str | None = Field(default=None, min_length=1, pattern=r".*\S.*")
    institution_id: uuid.UUID | None = None
    institution_name: str | None = None
    institution_logo_url: str | None = None


class TeacherRead(UserRead):
    staff_no: str


class StudentCreate(UserCreate):
    registration_no: str = Field(min_length=1, pattern=r".*\S.*")
    option_id: uuid.UUID


class StudentRead(UserRead):
    registration_no: str
    option_id: uuid.UUID


# Correction guide
class CorrectionGuideCreate(BaseModel):
    version: int = 1
    instructions: str | None = None
    rubric: dict[str, Any] | None = None
    correction_file: str | None = None
    reference_json: dict[str, Any] | None = None


class CorrectionGuideRead(ORMModel):
    id: uuid.UUID
    version: int
    instructions: str | None = None
    rubric: dict[str, Any] | None = None
    correction_file: str | None = None
    reference_json: dict[str, Any] | None = None


# Subject / Option
class SubjectCreate(BaseModel):
    name: str
    code: str


class SubjectRead(ORMModel):
    id: uuid.UUID
    name: str
    code: str


class OptionCreate(BaseModel):
    name: str
    code: str


class OptionRead(ORMModel):
    id: uuid.UUID
    name: str
    code: str


class OptionSubjectCreate(BaseModel):
    option_id: uuid.UUID
    subject_id: uuid.UUID
    coefficient: Decimal = Field(gt=0)


class OptionSubjectRead(ORMModel):
    option_id: uuid.UUID
    subject_id: uuid.UUID
    coefficient: Decimal


# Exam
class ExamCreate(BaseModel):
    title: str
    date: date
    total_marks: Decimal
    question_file: str | None = None
    status: ExamStatus = ExamStatus.DRAFT
    institution_id: uuid.UUID
    teacher_id: uuid.UUID | None = None
    subject_id: uuid.UUID
    correction_guide_id: uuid.UUID


class ExamRead(ORMModel):
    id: uuid.UUID
    title: str
    date: date
    total_marks: Decimal
    question_file: str | None = None
    status: ExamStatus
    institution_id: uuid.UUID
    teacher_id: uuid.UUID | None = None
    subject_id: uuid.UUID
    correction_guide_id: uuid.UUID


# Question
class QuestionCreate(BaseModel):
    statement: str | None = None
    max_score: Decimal
    exam_id: uuid.UUID


class QuestionRead(ORMModel):
    id: uuid.UUID
    statement: str | None = None
    max_score: Decimal
    exam_id: uuid.UUID


# Submission
class SubmissionCreate(BaseModel):
    document_uri: str
    exam_id: uuid.UUID
    student_id: uuid.UUID
    status: SubmissionStatus = SubmissionStatus.UPLOADED


class SubmissionRead(ORMModel):
    id: uuid.UUID
    document_uri: str
    status: SubmissionStatus
    exam_id: uuid.UUID
    student_id: uuid.UUID


# Exam grade
class ExamGradeCreate(BaseModel):
    score: Decimal
    status: GradeStatus = GradeStatus.AI_PROPOSED
    validated_at: datetime | None = None
    submission_id: uuid.UUID
    details: dict[str, Any] | None = None


class ExamGradeRead(ORMModel):
    id: uuid.UUID
    score: Decimal
    status: GradeStatus
    validated_at: datetime | None = None
    submission_id: uuid.UUID
    details: dict[str, Any] | None = None


# Averages
class SubjectAverageCreate(BaseModel):
    period: str
    average: Decimal
    student_id: uuid.UUID
    subject_id: uuid.UUID


class SubjectAverageRead(ORMModel):
    id: uuid.UUID
    period: str
    average: Decimal
    student_id: uuid.UUID
    subject_id: uuid.UUID


class OptionAverageCreate(BaseModel):
    period: str
    average: Decimal
    student_id: uuid.UUID
    option_id: uuid.UUID


class OptionAverageRead(ORMModel):
    id: uuid.UUID
    period: str
    average: Decimal
    student_id: uuid.UUID
    option_id: uuid.UUID


class GroupCreate(BaseModel):
    name: str


class GroupRead(ORMModel):
    id: uuid.UUID
    name: str
