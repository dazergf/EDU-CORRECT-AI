"""Authentication tests."""

from __future__ import annotations


def test_public_registration_creates_admin(client) -> None:
    institution = client.post(
        "/institutions/",
        json={"name": "Admin School"},
    )
    assert institution.status_code == 201

    registered = client.post(
        "/auth/register/admin",
        json={
            "full_name": "School Admin",
            "email": "admin-school@example.com",
            "password": "secret123",
            "institution_id": institution.json()["id"],
        },
    )
    assert registered.status_code == 201
    assert registered.json()["type"] == "admin"


def test_registration_rejects_blank_and_short_required_fields(client) -> None:
    response = client.post(
        "/auth/register/teacher",
        json={
            "full_name": " ",
            "email": " ",
            "password": "123",
            "institution_name": " ",
            "staff_no": " ",
        },
    )
    assert response.status_code == 422


def test_auth_flow(client) -> None:
    institution = client.post("/institutions/", json={"name": "Test Institution"}).json()
    institution_id = institution["id"]

    option = client.post("/options/", json={"name": "Science", "code": "SCI"}).json()
    option["id"]

    registered = client.post(
        "/auth/register/teacher",
        json={
            "full_name": "Teacher One",
            "email": "teacher@example.com",
            "password": "secret123",
            "institution_id": institution_id,
            "staff_no": "T001",
        },
    )
    assert registered.status_code == 201

    login = client.post(
        "/auth/login",
        data={"username": "teacher@example.com", "password": "secret123"},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]

    me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "teacher@example.com"
    assert me.json()["type"] == "teacher"


def test_teacher_can_set_up_institution(client) -> None:
    """A teacher who creates an institution can run the onboarding steps."""
    registered = client.post(
        "/auth/register/teacher",
        json={
            "full_name": "Admin Teacher",
            "email": "admin@example.com",
            "password": "secret123",
            "institution_name": "Onboarding School",
            "staff_no": "ADM-001",
        },
    )
    assert registered.status_code == 201
    teacher = registered.json()
    institution_id = teacher["institution_id"]

    login = client.post(
        "/auth/login",
        data={"username": "admin@example.com", "password": "secret123"},
    )
    assert login.status_code == 200
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}

    subject = client.post(
        "/subjects/",
        json={"name": "Mathematics", "code": "MATH"},
        headers=headers,
    )
    assert subject.status_code == 201

    option = client.post(
        "/options/",
        json={"name": "Science", "code": "SCI"},
        headers=headers,
    )
    assert option.status_code == 201

    link = client.post(
        "/option-subjects/",
        json={
            "option_id": option.json()["id"],
            "subject_id": subject.json()["id"],
            "coefficient": 4,
        },
        headers=headers,
    )
    assert link.status_code == 201

    guide = client.post(
        "/correction-guides/",
        json={"version": 1, "instructions": "Corriger avec bienveillance."},
        headers=headers,
    )
    assert guide.status_code == 201

    invited = client.post(
        "/auth/register/teacher",
        json={
            "full_name": "Invited Teacher",
            "email": "invited@example.com",
            "password": "secret123",
            "institution_id": institution_id,
            "staff_no": "T-002",
        },
        headers=headers,
    )
    assert invited.status_code == 201

    student = client.post(
        "/auth/register/student",
        json={
            "full_name": "Student One",
            "email": "student@example.com",
            "password": "secret123",
            "institution_id": institution_id,
            "registration_no": "S-001",
            "option_id": option.json()["id"],
        },
        headers=headers,
    )
    assert student.status_code == 201

    exam = client.post(
        "/exams/",
        json={
            "title": "Premier examen",
            "date": "2026-06-01",
            "total_marks": 20,
            "status": "DRAFT",
            "institution_id": institution_id,
            "teacher_id": teacher["id"],
            "subject_id": subject.json()["id"],
            "correction_guide_id": guide.json()["id"],
        },
        headers=headers,
    )
    assert exam.status_code == 201
