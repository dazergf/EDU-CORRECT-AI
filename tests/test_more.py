"""Additional API tests."""

from __future__ import annotations

from io import BytesIO


def _create_institution(client) -> dict:
    response = client.post("/institutions/", json={"name": "Test Institution"})
    assert response.status_code == 201
    return response.json()


def test_image_upload_accepts_png_and_svg(client, admin_headers) -> None:
    png = client.post(
        "/files/upload",
        files={"file": ("logo.png", BytesIO(b"\x89PNG\r\n"), "image/png")},
    )
    assert png.status_code == 201

    svg = client.post(
        "/files/upload",
        files={
            "file": (
                "logo.svg",
                BytesIO(b'<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
                "image/svg+xml",
            )
        },
    )
    assert svg.status_code == 201


def test_exam_document_upload_is_allowed_and_persisted(client, admin_headers) -> None:
    upload = client.post(
        "/files/upload",
        files={"file": ("questions.pdf", BytesIO(b"%PDF-1.4"), "application/pdf")},
    )
    assert upload.status_code == 201
    uploaded_url = upload.json()["url"]

    institution = _create_institution(client)
    subject = client.post("/subjects/", json={"name": "Mathematics", "code": "DOC-MATH"})
    assert subject.status_code == 201
    teacher = client.post(
        "/teachers/",
        json={
            "full_name": "Teacher",
            "email": "document-teacher@example.com",
            "institution_id": institution["id"],
            "staff_no": "DOC-1",
        },
    )
    assert teacher.status_code == 201
    guide = client.post(
        "/correction-guides/",
        json={
            "version": 1,
            "instructions": "Use the answer key",
            "correction_file": uploaded_url,
        },
    )
    assert guide.status_code == 201

    exam = client.post(
        "/exams/",
        json={
            "title": "Documented exam",
            "date": "2026-12-10",
            "total_marks": 20,
            "status": "DRAFT",
            "institution_id": institution["id"],
            "teacher_id": teacher.json()["id"],
            "subject_id": subject.json()["id"],
            "correction_guide_id": guide.json()["id"],
            "question_file": uploaded_url,
        },
    )
    assert exam.status_code == 201
    assert exam.json()["question_file"] == uploaded_url


def test_subject_and_option_crud(client, admin_headers) -> None:
    subject = client.post("/subjects/", json={"name": "Mathematics", "code": "MATH"})
    assert subject.status_code == 201
    subject_id = subject.json()["id"]

    option = client.post("/options/", json={"name": "Science", "code": "SCI"})
    assert option.status_code == 201
    option_id = option.json()["id"]

    link = client.post(
        "/option-subjects/",
        json={"option_id": option_id, "subject_id": subject_id, "coefficient": 2.5},
    )
    assert link.status_code == 201

    listed = client.get(f"/option-subjects/?option_id={option_id}", headers=admin_headers)
    assert listed.status_code == 200
    assert len(listed.json()) == 1

    deleted = client.delete(f"/option-subjects/{option_id}/{subject_id}")
    assert deleted.status_code == 204


def test_teacher_and_student_crud(client, admin_headers) -> None:
    institution = _create_institution(client)
    institution_id = institution["id"]

    teacher = client.post(
        "/teachers/",
        json={
            "full_name": "Teacher One",
            "email": "teacher@example.com",
            "institution_id": institution_id,
            "staff_no": "T001",
        },
    )
    assert teacher.status_code == 201

    option = client.post("/options/", json={"name": "Science", "code": "SCI"})
    assert option.status_code == 201
    option_id = option.json()["id"]

    student = client.post(
        "/students/",
        json={
            "full_name": "Student One",
            "email": "student@example.com",
            "institution_id": institution_id,
            "registration_no": "S001",
            "option_id": option_id,
        },
    )
    assert student.status_code == 201


def test_exam_submission_and_grade_flow(client, admin_headers) -> None:
    institution = _create_institution(client)
    institution_id = institution["id"]

    teacher = client.post(
        "/teachers/",
        json={
            "full_name": "Teacher One",
            "email": "teacher@example.com",
            "institution_id": institution_id,
            "staff_no": "T001",
        },
    )
    assert teacher.status_code == 201
    teacher_id = teacher.json()["id"]

    subject = client.post("/subjects/", json={"name": "Mathematics", "code": "MATH"})
    assert subject.status_code == 201
    subject_id = subject.json()["id"]

    guide = client.post("/correction-guides/", json={"version": 1, "instructions": "Solve all questions"})
    assert guide.status_code == 201
    guide_id = guide.json()["id"]

    exam = client.post(
        "/exams/",
        json={
            "title": "Midterm",
            "date": "2026-01-01",
            "total_marks": 20,
            "status": "DRAFT",
            "institution_id": institution_id,
            "teacher_id": teacher_id,
            "subject_id": subject_id,
            "correction_guide_id": guide_id,
        },
    )
    assert exam.status_code == 201
    exam_id = exam.json()["id"]

    question = client.post(
        "/questions/",
        json={"statement": "uploads/question.txt", "max_score": 10, "exam_id": exam_id},
    )
    assert question.status_code == 201

    option = client.post("/options/", json={"name": "Science", "code": "SCI"})
    assert option.status_code == 201
    option_id = option.json()["id"]

    student = client.post(
        "/students/",
        json={
            "full_name": "Student One",
            "email": "student@example.com",
            "institution_id": institution_id,
            "registration_no": "S001",
            "option_id": option_id,
        },
    )
    assert student.status_code == 201
    student_id = student.json()["id"]

    submission = client.post(
        "/submissions/",
        json={
            "document_uri": "uploads/copy.pdf",
            "status": "UPLOADED",
            "exam_id": exam_id,
            "student_id": student_id,
        },
    )
    assert submission.status_code == 201
    submission_id = submission.json()["id"]

    duplicate_submission = client.post(
        "/submissions/",
        json={
            "document_uri": "uploads/copy-duplicate.pdf",
            "status": "UPLOADED",
            "exam_id": exam_id,
            "student_id": student_id,
        },
    )
    assert duplicate_submission.status_code == 409
    assert duplicate_submission.json()["detail"] == "Submission already exists"

    other_student = client.post(
        "/students/",
        json={
            "full_name": "Student Two",
            "email": "student2@example.com",
            "institution_id": institution_id,
            "registration_no": "S002",
            "option_id": option_id,
        },
    )
    assert other_student.status_code == 201
    other_student_id = other_student.json()["id"]

    other_submission = client.post(
        "/submissions/",
        json={
            "document_uri": "uploads/copy-other.pdf",
            "status": "UPLOADED",
            "exam_id": exam_id,
            "student_id": other_student_id,
        },
    )
    assert other_submission.status_code == 201

    reassignment = client.patch(
        f"/submissions/{submission_id}",
        json={
            "document_uri": "uploads/copy.pdf",
            "status": "UPLOADED",
            "exam_id": exam_id,
            "student_id": student_id,
        },
    )
    assert reassignment.status_code == 200

    grade = client.post(
        "/exam-grades/",
        json={
            "score": 8,
            "status": "AI_PROPOSED",
            "submission_id": submission_id,
        },
    )
    assert grade.status_code == 201
    assert grade.json()["status"] == "AI_PROPOSED"
