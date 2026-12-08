"""Average calculation services.

Averages are computed on a 0-20 bulletin scale. Every exam of a subject
belonging to the student's option is taken into account; a missing or
non-validated grade is worth zero. This keeps a class's averages comparable
even when a student missed an exam.
"""

from __future__ import annotations

import uuid
from decimal import Decimal

from sqlalchemy import and_, select
from sqlalchemy.orm import Session

from backend.database.models import (
    Exam,
    ExamGrade,
    ExamStatus,
    GradeStatus,
    Option,
    OptionAverage,
    OptionSubject,
    Student,
    Subject,
    SubjectAverage,
    Submission,
)

BULLETIN_SCALE = Decimal(20)


class AverageServiceError(Exception):
    pass


def _normalized_score(
    score: Decimal | None, total_marks: Decimal | None
) -> Decimal | None:
    """Return a grade normalized to 20, or None when there is no grade."""

    if score is None or total_marks is None:
        return None
    total = Decimal(total_marks)
    if total <= 0:
        return Decimal(0)
    normalized = Decimal(score) / total * BULLETIN_SCALE
    return max(Decimal(0), min(BULLETIN_SCALE, normalized))


def compute_subject_average(db: Session, student_id: str, subject_id: str, period: str) -> SubjectAverage:
    student_uuid = uuid.UUID(student_id)
    subject_uuid = uuid.UUID(subject_id)

    student = db.get(Student, student_uuid)
    if student is None:
        raise AverageServiceError("Student not found")
    subject = db.get(Subject, subject_uuid)
    if subject is None:
        raise AverageServiceError("Subject not found")

    link = db.scalar(
        select(OptionSubject)
        .where(OptionSubject.option_id == student.option_id)
        .where(OptionSubject.subject_id == subject_uuid)
    )
    if link is None:
        raise AverageServiceError("Subject is not linked to the student's option")

    # All active exams of this subject in the student's institution. Draft
    # exams are not part of the bulletin yet.
    rows = db.execute(
        select(Exam.total_marks, ExamGrade.score, ExamGrade.status)
        .outerjoin(
            Submission,
            and_(
                Submission.exam_id == Exam.id,
                Submission.student_id == student_uuid,
            ),
        )
        .outerjoin(ExamGrade, ExamGrade.submission_id == Submission.id)
        .where(Exam.subject_id == subject_uuid)
        .where(Exam.institution_id == student.institution_id)
        .where(Exam.status != ExamStatus.DRAFT)
    ).all()

    if not rows:
        raise AverageServiceError("No exams found for this subject")

    total = Decimal(0)
    for total_marks, score, status in rows:
        if status != GradeStatus.VALIDATED:
            continue
        normalized = _normalized_score(score, total_marks)
        if normalized is not None:
            total += normalized
    average = total / Decimal(len(rows))

    existing = db.scalars(
        select(SubjectAverage)
        .where(SubjectAverage.student_id == student_uuid)
        .where(SubjectAverage.subject_id == subject_uuid)
        .where(SubjectAverage.period == period)
    ).first()

    if existing is None:
        existing = SubjectAverage(
            period=period,
            average=average.quantize(Decimal("0.01")),
            student_id=student_uuid,
            subject_id=subject_uuid,
        )
        db.add(existing)
    else:
        existing.average = average.quantize(Decimal("0.01"))

    db.commit()
    db.refresh(existing)
    return existing


def compute_option_average(db: Session, student_id: str, option_id: str, period: str) -> OptionAverage:
    student_uuid = uuid.UUID(student_id)
    option_uuid = uuid.UUID(option_id)

    student = db.get(Student, student_uuid)
    if student is None:
        raise AverageServiceError("Student not found")
    option = db.get(Option, option_uuid)
    if option is None:
        raise AverageServiceError("Option not found")
    if student.option_id != option_uuid:
        raise AverageServiceError("Student does not belong to this option")

    links = db.scalars(select(OptionSubject).where(OptionSubject.option_id == option_uuid)).all()
    if not links:
        raise AverageServiceError("No subjects linked to this option")

    weighted_sum = Decimal(0)
    total_weight = Decimal(0)
    for link in links:
        # A subject without exams has no note to count. It is ignored rather
        # than dragging the option average down with a zero.
        has_exams = db.scalar(
            select(Exam.id)
            .where(Exam.subject_id == link.subject_id)
            .where(Exam.institution_id == student.institution_id)
            .where(Exam.status != ExamStatus.DRAFT)
            .limit(1)
        )
        if has_exams is None:
            continue

        subject_average = compute_subject_average(db, student_id, str(link.subject_id), period)
        weighted_sum += subject_average.average * link.coefficient
        total_weight += link.coefficient

    if total_weight == 0:
        raise AverageServiceError("No exams linked to this option")

    average = weighted_sum / total_weight

    existing = db.scalars(
        select(OptionAverage)
        .where(OptionAverage.student_id == student_uuid)
        .where(OptionAverage.option_id == option_uuid)
        .where(OptionAverage.period == period)
    ).first()

    if existing is None:
        existing = OptionAverage(
            period=period,
            average=average.quantize(Decimal("0.01")),
            student_id=student_uuid,
            option_id=option_uuid,
        )
        db.add(existing)
    else:
        existing.average = average.quantize(Decimal("0.01"))

    db.commit()
    db.refresh(existing)
    return existing
