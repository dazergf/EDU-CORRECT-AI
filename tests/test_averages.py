"""Average computation tests."""

from __future__ import annotations

from datetime import date
from decimal import Decimal

import pytest

from backend.database.models import (
    CorrectionGuide,
    Exam,
    ExamGrade,
    ExamStatus,
    GradeStatus,
    Institution,
    Option,
    OptionSubject,
    Student,
    Subject,
    Submission,
    SubmissionStatus,
    Teacher,
)
from backend.services.averages_service import (
    AverageServiceError,
    compute_option_average,
    compute_subject_average,
)


def _seed(db_session, subject_coefficient: float = 2.0):
    institution = Institution(name="Test Institution")
    db_session.add(institution)
    db_session.commit()

    teacher = Teacher(full_name="Teacher", email="t@example.com", institution_id=institution.id, staff_no="T1")
    db_session.add(teacher)
    db_session.commit()

    subject = Subject(name="Math", code="MATH")
    db_session.add(subject)
    db_session.commit()

    option = Option(name="Science", code="SCI")
    db_session.add(option)
    db_session.commit()

    db_session.add(OptionSubject(option_id=option.id, subject_id=subject.id, coefficient=subject_coefficient))
    db_session.commit()

    guide = CorrectionGuide(version=1)
    db_session.add(guide)
    db_session.commit()

    student = Student(
        full_name="Student",
        email="s@example.com",
        institution_id=institution.id,
        registration_no="S1",
        option_id=option.id,
    )
    db_session.add(student)
    db_session.commit()

    return {
        "institution": institution,
        "teacher": teacher,
        "subject": subject,
        "option": option,
        "guide": guide,
        "student": student,
    }


def _add_exam(
    db_session,
    data,
    title: str,
    total_marks: Decimal,
    status: ExamStatus = ExamStatus.PUBLISHED,
) -> Exam:
    exam = Exam(
        title=title,
        date=date(2026, 1, 1),
        total_marks=total_marks,
        status=status,
        institution_id=data["institution"].id,
        teacher_id=data["teacher"].id,
        subject_id=data["subject"].id,
        correction_guide_id=data["guide"].id,
    )
    db_session.add(exam)
    db_session.commit()
    return exam


def _add_grade(
    db_session,
    data,
    exam: Exam,
    score: Decimal,
    status: GradeStatus = GradeStatus.VALIDATED,
) -> ExamGrade:
    submission = Submission(
        document_uri="uploads/copy.pdf",
        exam_id=exam.id,
        student_id=data["student"].id,
        status=SubmissionStatus.GRADED,
    )
    db_session.add(submission)
    db_session.commit()

    grade = ExamGrade(score=score, status=status, submission_id=submission.id)
    db_session.add(grade)
    db_session.commit()
    return grade


def test_subject_average_normalizes_to_20(db_session) -> None:
    data = _seed(db_session)
    exam = _add_exam(db_session, data, "Midterm", Decimal(10))
    _add_grade(db_session, data, exam, Decimal(8))

    result = compute_subject_average(
        db_session, str(data["student"].id), str(data["subject"].id), "2026-S1"
    )

    assert result.average == Decimal("16.00")


def test_option_average_uses_coefficients(db_session) -> None:
    data = _seed(db_session)
    exam = _add_exam(db_session, data, "Midterm", Decimal(10))
    _add_grade(db_session, data, exam, Decimal(8))

    result = compute_option_average(
        db_session, str(data["student"].id), str(data["option"].id), "2026-S1"
    )

    assert result.average == Decimal("16.00")


def test_missing_exam_counts_as_zero(db_session) -> None:
    data = _seed(db_session)
    first = _add_exam(db_session, data, "First", Decimal(10))
    _add_exam(db_session, data, "Second", Decimal(10))
    _add_grade(db_session, data, first, Decimal(8))

    subject = compute_subject_average(
        db_session, str(data["student"].id), str(data["subject"].id), "2026-S1"
    )
    option = compute_option_average(
        db_session, str(data["student"].id), str(data["option"].id), "2026-S1"
    )

    assert subject.average == Decimal("8.00")
    assert option.average == Decimal("8.00")


def test_non_validated_grade_counts_as_zero(db_session) -> None:
    data = _seed(db_session)
    first = _add_exam(db_session, data, "First", Decimal(10))
    second = _add_exam(db_session, data, "Second", Decimal(10))
    _add_grade(db_session, data, first, Decimal(8))
    _add_grade(db_session, data, second, Decimal(10), status=GradeStatus.AI_PROPOSED)

    result = compute_subject_average(
        db_session, str(data["student"].id), str(data["subject"].id), "2026-S1"
    )

    assert result.average == Decimal("8.00")


def test_draft_exam_is_not_part_of_the_bulletin(db_session) -> None:
    data = _seed(db_session)
    first = _add_exam(db_session, data, "Published", Decimal(10))
    _add_exam(db_session, data, "Draft", Decimal(10), status=ExamStatus.DRAFT)
    _add_grade(db_session, data, first, Decimal(8))

    result = compute_subject_average(
        db_session, str(data["student"].id), str(data["subject"].id), "2026-S1"
    )

    assert result.average == Decimal("16.00")


def test_exams_with_different_total_marks_are_normalized(db_session) -> None:
    data = _seed(db_session)
    first = _add_exam(db_session, data, "Out of 10", Decimal(10))
    second = _add_exam(db_session, data, "Out of 100", Decimal(100))
    _add_grade(db_session, data, first, Decimal(8))
    _add_grade(db_session, data, second, Decimal(80))

    result = compute_subject_average(
        db_session, str(data["student"].id), str(data["subject"].id), "2026-S1"
    )

    assert result.average == Decimal("16.00")


def test_subject_without_exam_raises(db_session) -> None:
    data = _seed(db_session)
    other_subject = Subject(name="Physics", code="PHY")
    db_session.add(other_subject)
    db_session.commit()
    db_session.add(
        OptionSubject(
            option_id=data["option"].id,
            subject_id=other_subject.id,
            coefficient=1.0,
        )
    )
    db_session.commit()

    with pytest.raises(AverageServiceError, match="No exams"):
        compute_subject_average(
            db_session, str(data["student"].id), str(other_subject.id), "2026-S1"
        )


def test_option_average_ignores_subject_without_exam(db_session) -> None:
    data = _seed(db_session)
    other_subject = Subject(name="Physics", code="PHY")
    db_session.add(other_subject)
    db_session.commit()
    db_session.add(
        OptionSubject(
            option_id=data["option"].id,
            subject_id=other_subject.id,
            coefficient=1.0,
        )
    )
    db_session.commit()

    first = _add_exam(db_session, data, "Midterm", Decimal(10))
    _add_grade(db_session, data, first, Decimal(8))

    result = compute_option_average(
        db_session, str(data["student"].id), str(data["option"].id), "2026-S1"
    )

    # Physics has no exam yet: it does not weigh down the option average.
    assert result.average == Decimal("16.00")


def test_option_without_any_exam_raises(db_session) -> None:
    data = _seed(db_session)

    with pytest.raises(AverageServiceError, match="No exams linked"):
        compute_option_average(
            db_session, str(data["student"].id), str(data["option"].id), "2026-S1"
        )


def test_subject_must_belong_to_student_option(db_session) -> None:
    data = _seed(db_session)
    other_subject = Subject(name="Physics", code="PHY")
    db_session.add(other_subject)
    db_session.commit()

    with pytest.raises(AverageServiceError, match="not linked"):
        compute_subject_average(
            db_session, str(data["student"].id), str(other_subject.id), "2026-S1"
        )
