"""SQLAlchemy ORM models for EDU-CORRECT-AI.

Derived from `docs/class diagram [uml ].drawio`.
"""

from __future__ import annotations

import enum
import uuid
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


def uuid_pk() -> Mapped[uuid.UUID]:
    return mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)


class ExamStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    CLOSED = "CLOSED"
    ARCHIVED = "ARCHIVED"


class SubmissionStatus(str, enum.Enum):
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    GRADED = "GRADED"
    FAILED = "FAILED"


class GradeStatus(str, enum.Enum):
    AI_PROPOSED = "AI_PROPOSED"
    UNDER_REVIEW = "UNDER_REVIEW"
    VALIDATED = "VALIDATED"
    REJECTED = "REJECTED"


class Institution(Base):
    __tablename__ = "institutions"

    id: Mapped[uuid.UUID] = uuid_pk()
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    logo_url: Mapped[str | None] = mapped_column(String(512))

    users: Mapped[list[User]] = relationship(back_populates="institution")
    exams: Mapped[list[Exam]] = relationship(back_populates="institution")


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = uuid_pk()
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    institution_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("institutions.id"), nullable=False
    )
    type: Mapped[str] = mapped_column(String(32), nullable=False)

    institution: Mapped[Institution] = relationship(back_populates="users")
    groups: Mapped[list[Group]] = relationship(
        secondary="user_groups", back_populates="users"
    )

    __mapper_args__ = {"polymorphic_on": "type", "polymorphic_identity": "user"}


class Admin(User):
    __tablename__ = "admins"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True
    )

    __mapper_args__ = {"polymorphic_identity": "admin"}


class Teacher(User):
    __tablename__ = "teachers"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True
    )
    staff_no: Mapped[str] = mapped_column(String(64), nullable=False)

    exams: Mapped[list[Exam]] = relationship(back_populates="teacher")

    __mapper_args__ = {"polymorphic_identity": "teacher"}


class Student(User):
    __tablename__ = "students"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True
    )
    registration_no: Mapped[str] = mapped_column(String(64), nullable=False)
    option_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("options.id"), nullable=False
    )

    option: Mapped[Option] = relationship(back_populates="students")
    submissions: Mapped[list[Submission]] = relationship(back_populates="student")
    subject_averages: Mapped[list[SubjectAverage]] = relationship(
        back_populates="student"
    )
    option_averages: Mapped[list[OptionAverage]] = relationship(
        back_populates="student"
    )

    __mapper_args__ = {"polymorphic_identity": "student"}


class CorrectionGuide(Base):
    __tablename__ = "correction_guides"

    id: Mapped[uuid.UUID] = uuid_pk()
    version: Mapped[int] = mapped_column(nullable=False, default=1)
    instructions: Mapped[str | None] = mapped_column(Text)
    rubric: Mapped[dict | None] = mapped_column(JSON)
    correction_file: Mapped[str | None] = mapped_column(String(512))
    reference_json: Mapped[dict | None] = mapped_column(JSON)

    exams: Mapped[list[Exam]] = relationship(back_populates="correction_guide")


class Subject(Base):
    __tablename__ = "subjects"

    id: Mapped[uuid.UUID] = uuid_pk()
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    code: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)

    exams: Mapped[list[Exam]] = relationship(back_populates="subject")
    option_links: Mapped[list[OptionSubject]] = relationship(back_populates="subject")
    averages: Mapped[list[SubjectAverage]] = relationship(back_populates="subject")


class Option(Base):
    __tablename__ = "options"

    id: Mapped[uuid.UUID] = uuid_pk()
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    code: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)

    students: Mapped[list[Student]] = relationship(back_populates="option")
    subject_links: Mapped[list[OptionSubject]] = relationship(back_populates="option")
    averages: Mapped[list[OptionAverage]] = relationship(back_populates="option")


class OptionSubject(Base):
    __tablename__ = "option_subjects"

    option_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("options.id"), primary_key=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id"), primary_key=True
    )
    coefficient: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    option: Mapped[Option] = relationship(back_populates="subject_links")
    subject: Mapped[Subject] = relationship(back_populates="option_links")


class Exam(Base):
    __tablename__ = "exams"

    id: Mapped[uuid.UUID] = uuid_pk()
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    date: Mapped[date] = mapped_column(Date, nullable=False)
    total_marks: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    question_file: Mapped[str | None] = mapped_column(String(512))
    status: Mapped[ExamStatus] = mapped_column(
        Enum(ExamStatus, name="exam_status"), nullable=False, default=ExamStatus.DRAFT
    )

    institution_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("institutions.id"), nullable=False
    )
    teacher_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id"), nullable=True
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id"), nullable=False
    )
    correction_guide_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("correction_guides.id"), nullable=False
    )

    institution: Mapped[Institution] = relationship(back_populates="exams")
    teacher: Mapped[Teacher] = relationship(back_populates="exams")
    subject: Mapped[Subject] = relationship(back_populates="exams")
    correction_guide: Mapped[CorrectionGuide] = relationship(back_populates="exams")
    questions: Mapped[list[Question]] = relationship(back_populates="exam")
    submissions: Mapped[list[Submission]] = relationship(back_populates="exam")


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[uuid.UUID] = uuid_pk()
    statement: Mapped[str | None] = mapped_column(String(512))
    max_score: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    exam_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("exams.id"), nullable=False
    )

    exam: Mapped[Exam] = relationship(back_populates="questions")


class Submission(Base):
    __tablename__ = "submissions"
    __table_args__ = (
        UniqueConstraint("exam_id", "student_id", name="uq_submission_exam_student"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    document_uri: Mapped[str] = mapped_column(String(512), nullable=False)
    status: Mapped[SubmissionStatus] = mapped_column(
        Enum(SubmissionStatus, name="submission_status"),
        nullable=False,
        default=SubmissionStatus.UPLOADED,
    )

    exam_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("exams.id"), nullable=False
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id"), nullable=False
    )

    exam: Mapped[Exam] = relationship(back_populates="submissions")
    student: Mapped[Student] = relationship(back_populates="submissions")
    grade: Mapped[ExamGrade | None] = relationship(
        back_populates="submission", uselist=False
    )


class ExamGrade(Base):
    __tablename__ = "exam_grades"

    id: Mapped[uuid.UUID] = uuid_pk()
    score: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[GradeStatus] = mapped_column(
        Enum(GradeStatus, name="grade_status"),
        nullable=False,
        default=GradeStatus.AI_PROPOSED,
    )
    validated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    details: Mapped[dict | None] = mapped_column(JSON)

    submission_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("submissions.id"), nullable=False, unique=True
    )

    submission: Mapped[Submission] = relationship(back_populates="grade")


class SubjectAverage(Base):
    __tablename__ = "subject_averages"
    __table_args__ = (
        UniqueConstraint("student_id", "subject_id", "period", name="uq_subject_average"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    period: Mapped[str] = mapped_column(String(64), nullable=False)
    average: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id"), nullable=False
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id"), nullable=False
    )

    student: Mapped[Student] = relationship(back_populates="subject_averages")
    subject: Mapped[Subject] = relationship(back_populates="averages")


class OptionAverage(Base):
    __tablename__ = "option_averages"
    __table_args__ = (
        UniqueConstraint("student_id", "option_id", "period", name="uq_option_average"),
    )

    id: Mapped[uuid.UUID] = uuid_pk()
    period: Mapped[str] = mapped_column(String(64), nullable=False)
    average: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("students.id"), nullable=False
    )
    option_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("options.id"), nullable=False
    )

    student: Mapped[Student] = relationship(back_populates="option_averages")
    option: Mapped[Option] = relationship(back_populates="averages")


class Group(Base):
    __tablename__ = "groups"

    id: Mapped[uuid.UUID] = uuid_pk()
    name: Mapped[str] = mapped_column(String(128), nullable=False, unique=True)

    users: Mapped[list[User]] = relationship(
        secondary="user_groups", back_populates="groups"
    )


class UserGroup(Base):
    __tablename__ = "user_groups"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), primary_key=True
    )
    group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("groups.id"), primary_key=True
    )
