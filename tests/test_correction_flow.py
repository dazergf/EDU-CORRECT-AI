"""Correction flow tests."""

from __future__ import annotations

from decimal import Decimal

from backend.ai.mock_provider import MockAIProvider
from backend.ai.schemas import CorrectionReference, ReferenceQuestion
from backend.database.models import (
    CorrectionGuide,
    Exam,
    Institution,
    Option,
    Student,
    Subject,
    Submission,
    Teacher,
)
from backend.scoring.rules import can_publish
from backend.services.correction_service import (
    analyze_reference,
    correct_submission,
    validate_grade,
)


def test_correction_flow(db_session) -> None:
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

    guide = CorrectionGuide(version=1, instructions="Solve")
    db_session.add(guide)
    db_session.commit()

    exam = Exam(
        title="Midterm",
        date=__import__("datetime").date(2026, 1, 1),
        total_marks=Decimal(10),
        status=__import__("backend.database.models", fromlist=["ExamStatus"]).ExamStatus.DRAFT,
        institution_id=institution.id,
        teacher_id=teacher.id,
        subject_id=subject.id,
        correction_guide_id=guide.id,
    )
    db_session.add(exam)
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

    submission = Submission(document_uri="uploads/copy.pdf", exam_id=exam.id, student_id=student.id)
    db_session.add(submission)
    db_session.commit()

    provider = MockAIProvider()
    analyzed = analyze_reference(db_session, str(guide.id), "uploads/correction.pdf", provider)
    # Override mock empty reference with a real one-question reference.
    analyzed.reference_json = CorrectionReference(
        exam_id=str(exam.id),
        questions=[ReferenceQuestion(question_id="q1", expected_answer="42", steps=[], max_score=10, criteria=[])],
    ).model_dump()
    db_session.commit()

    grade = correct_submission(db_session, str(submission.id), provider)
    assert grade.score == Decimal("1.00")
    assert grade.status.value == "AI_PROPOSED"
    assert grade.details is not None

    validated = validate_grade(db_session, str(grade.id), status=__import__("backend.database.models", fromlist=["GradeStatus"]).GradeStatus.VALIDATED)
    assert can_publish(validated.status)
