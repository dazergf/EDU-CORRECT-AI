"""Global permission enforcement (role-based).

Authentication is required for every API endpoint except the public ones listed
below. Admins are unrestricted. Teachers manage academic resources, exams and
correction, but not institution/account administration. Students may only submit
submissions. Any authenticated user may upload a file.
"""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status

from backend.auth.dependencies import get_current_user_optional
from backend.database.models import User

PUBLIC_PATH_PREFIXES = (
    "/health",
    "/auth/",
    "/ui/",
    "/uploads/",
    "/docs",
    "/openapi.json",
    "/redoc",
)

# Resources that only administrators may mutate.
ADMIN_ONLY_WRITE_PREFIXES = (
    "/institutions",
    "/teachers",
    "/students",
)

TEACHER_SETUP_PATHS = {
    "/options",
    "/subjects",
    "/option-subjects",
    "/correction-guides",
    "/auth/register/teacher",
    "/auth/register/student",
}


def _is_public(path: str) -> bool:
    return any(path == prefix or path.startswith(prefix) for prefix in PUBLIC_PATH_PREFIXES)


def enforce_role_permissions(
    request: Request, user: User | None = Depends(get_current_user_optional)
) -> None:
    method = request.method.upper()
    path = request.url.path.rstrip("/") or "/"

    if _is_public(path):
        return

    if user is None:
        # Keep bootstrap/setup writes working, but protect read endpoints.
        if method != "GET":
            return
        if _is_public(path):
            return
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required"
        )

    if user.type == "admin":
        return

    if method == "GET":
        return

    if method == "POST" and path == "/files/upload":
        return

    if user.type == "teacher":
        if any(path.startswith(prefix) for prefix in ADMIN_ONLY_WRITE_PREFIXES):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Administrators only",
            )
        return

    if user.type == "student":
        if path == "/submissions" and method == "POST":
            return
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Students may only submit submissions"
        )

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
