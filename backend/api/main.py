"""FastAPI application entrypoint for EDU-CORRECT-AI."""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.api.routers.auth import router as auth_router
from backend.api.routers.averages import router as averages_router
from backend.api.routers.correction import router as correction_router
from backend.api.routers.correction_guides import router as correction_guides_router
from backend.api.routers.exam_grades import router as exam_grades_router
from backend.api.routers.exams import router as exams_router
from backend.api.routers.files import router as files_router
from backend.api.routers.groups import router as groups_router
from backend.api.routers.institutions import router as institutions_router
from backend.api.routers.option_averages import router as option_averages_router
from backend.api.routers.option_subjects import router as option_subjects_router
from backend.api.routers.options import router as options_router
from backend.api.routers.questions import router as questions_router
from backend.api.routers.students import router as students_router
from backend.api.routers.subject_averages import router as subject_averages_router
from backend.api.routers.subjects import router as subjects_router
from backend.api.routers.submissions import router as submissions_router
from backend.api.routers.teachers import router as teachers_router
from backend.auth.permissions import enforce_role_permissions
from backend.database.config import get_db

app = FastAPI(
    title="EDU-CORRECT-AI",
    version="0.1.0",
    telemetry={"tracing": False, "metrics": False, "logs": False},
    dependencies=[Depends(enforce_role_permissions)],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def revalidate_frontend_assets(request: Request, call_next):
    """Force browsers to revalidate the split frontend modules.

    ES modules can otherwise mix a fresh module with a stale cached dependency
    after a deployment, which breaks imports.
    """
    response = await call_next(request)
    if request.url.path.startswith("/ui/"):
        response.headers["Cache-Control"] = "no-cache"
    return response

app.include_router(institutions_router)
app.include_router(teachers_router)
app.include_router(students_router)
app.include_router(subjects_router)
app.include_router(options_router)
app.include_router(option_subjects_router)
app.include_router(correction_guides_router)
app.include_router(correction_router)
app.include_router(averages_router)
app.include_router(auth_router)
app.include_router(groups_router)
app.include_router(files_router)
app.include_router(exams_router)
app.include_router(questions_router)
app.include_router(submissions_router)
app.include_router(exam_grades_router)
app.include_router(subject_averages_router)
app.include_router(option_averages_router)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/ui", StaticFiles(directory="frontend", html=True), name="frontend")


@app.get("/health")
def health(db: Annotated[Session, Depends(get_db)]) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
