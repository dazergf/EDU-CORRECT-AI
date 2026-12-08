# AGENTS.md

## Repository state
- Repository now contains ORM models/DB config/schemas (`backend/database/`), Alembic migrations (`alembic/`), a FastAPI app with CRUD routers, file upload, correction workflow, and auth/groups (`backend/api/`), AI provider/schemas (`backend/ai/`), scoring engine (`backend/scoring/`), services (`backend/services/`), pytest tests (`tests/`), CI (`/.github/workflows/ci.yml`), a mobile-first frontend (`frontend/`), and a Python virtualenv (`.venv`); otherwise still no runtime configuration.
- The only committed artifact is `docs/class diagram [uml ].drawio`, which defines the business model.
- `backend/{evaluateur,files,ocr}` are still empty; `backend/api/`, `backend/database/`, `frontend/` now contain code.
- ORM models/config/schemas: `backend/database/` (`models.py`, `config.py`, `schemas.py`).
- Do not assume any feature, endpoint, dependency, command, or service exists. Verify in the tree first.

## Stack (installed in `.venv`)
- FastAPI, Uvicorn, SQLAlchemy, Alembic, psycopg2-binary.
- Frontend: HTML/CSS/JavaScript (mobile-first, no build step).
## Business model (authoritative until code exists)
- `User` is the base type; `Teacher` and `Student` inherit from it.
- `Institution` manages `User`s and owns `Exam`s.
- `Teacher` creates `Exam`s.
- `Exam` belongs to an `Institution` and a `Subject`; is corrected with a `CorrectionGuide`; contains `Question`s; receives `Submission`s.
- `Subject` and `Option` are many-to-many through `OptionSubject`, which carries `coefficient`.
- `Student` enrolls in exactly one `Option`; submits `Submission`s; earns `SubjectAverage` and `OptionAverage`.
- Averages belong to a student, a subject/option, and a `period`.
- A subject average covers every non-draft exam of that subject in the student's institution and is normalized to 20; a missing or non-validated grade counts as 0. The option average weights the subjects that have at least one non-draft exam by their `OptionSubject.coefficient`; subjects with no exam are ignored because there is no note to count.
- Status enums: `ExamStatus` = DRAFT, PUBLISHED, CLOSED, ARCHIVED; `SubmissionStatus` = UPLOADED, PROCESSING, GRADED, FAILED; `GradeStatus` = AI_PROPOSED, UNDER_REVIEW, VALIDATED, REJECTED.

## Domain rules that must not be violated
- "Option" means a filière/specialty, not an optional subject.
- The coefficient lives on `OptionSubject`, not on `Subject` or `Option`.
- AI may only propose grades (`AI_PROPOSED`); final publication requires `VALIDATED`.
- Keep the scoring engine independent of LLMs.
- Keep OCR confidence distinct from grading confidence.
- Heavy processing must be asynchronous.
- No secrets or API keys in the repository.

## Commands
- Virtualenv: `python3 -m venv .venv`; activate with `source .venv/bin/activate`.
- Install deps: `pip install -r requirements.txt`.
- Environment: copy `.env.example` to `.env` and set `DATABASE_URL`.
- Migrations: `alembic revision -m "..."`, `alembic upgrade head`.
- Run API: `uvicorn backend.api.main:app --reload`.
- Docker: `docker compose up --build`.
- Tests: `pytest` (SQLite-backed API tests in `tests/`).
- Lint: `ruff check .`.
- Typecheck: `mypy --explicit-package-bases backend`.
- Build/dev shortcuts: `make install`, `make lint`, `make typecheck`, `make test`, `make migrate`, `make run`, `make docker`.
## Working rules
- Explore the repository before changing anything; this project has no implemented features yet.
- Do not create functionality that was not requested.
- Preserve the UML business model unless a change is justified and explained.
- Add relevant tests with any code change and verify existing behavior.