# EDU-CORRECT-AI

<p align="center">
  <strong>Intelligent Examination Correction Platform Powered by Multimodal AI</strong>
</p>

<p align="center">
  Transforming examination correction through Artificial Intelligence, document intelligence and multimodal Large Language Models.
</p>

<p align="center">
  <img src="docs/assets/educorrect-ai-banner.svg" alt="EDU-CORRECT-AI Banner" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/Alembic-6BA81E?style=for-the-badge" alt="Alembic">
</p>

---

> **Public demonstration, not the full commercial solution.**
> This repository demonstrates the core correction workflow: examination subject, teacher-provided correction guide, student copies, multimodal AI analysis and human-reviewed results. The complete solution extends it with dedicated OCR, advanced document capture, physical scanner integration and professional examination management. [Learn more](#complete-solution--professional-deployment).

## Overview

**EDU-CORRECT-AI** is an intelligent examination correction platform designed to help educational institutions and teachers automate and accelerate the evaluation of student examination papers using multimodal artificial intelligence.

The platform combines modern backend engineering, document processing, structured grading and multimodal Large Language Models (LLMs) to transform traditional examination correction workflows.

Teachers can upload examination documents, official correction guides and student submissions, select an AI provider, execute the correction process and obtain structured grading results.

The project aims to make large-scale examination correction faster, more efficient, more accessible and less expensive while preserving academic quality and human oversight.

## The Problem: Where the Idea Comes From

### A real challenge observed in the Republic of the Congo

EDU-CORRECT-AI was born from an observation about examination management in the Republic of the Congo.

The correction and deliberation process for large-scale examinations can take considerable time. In some cases, students may wait approximately three months between the end of their examinations and the publication of their results.

This creates several challenges:

- **Long waiting periods:** students wait months for their academic results.
- **High operational costs:** large examination campaigns require substantial financial and organizational resources.
- **Human resource requirements:** thousands of teachers and examiners may be mobilized to correct large volumes of examination papers.
- **Administrative complexity:** collecting, distributing, correcting, consolidating and validating grades involves multiple stages.
- **Limited scalability:** increasing the number of examination papers generally increases the time, workforce and resources required.

These challenges motivated the creation of EDU-CORRECT-AI.

### The Vision: From Three Months to Less Than One Week

The ambition is to transform examination correction cycles that can take approximately three months into a process that targets **less than one week**, depending on the number of submissions, available computing resources, application instances and institutional organization.

The platform also aims to reduce correction-related operational costs by automating repetitive evaluation tasks and allowing teachers to focus on reviewing complex answers, validating results and maintaining academic standards.

This is a performance objective, not a guaranteed result. Actual processing time depends on workload, infrastructure, AI model performance and institutional validation procedures.

## Beyond the Republic of the Congo

Examination digitization and automated assessment are not limited to developing countries.

Educational systems in countries such as France and the United Kingdom already use digital examination workflows and explore automated or computer-assisted assessment.

EDU-CORRECT-AI builds on this technological direction while addressing the specific operational challenges of educational institutions where large-scale correction remains resource-intensive.

The long-term vision is to provide an adaptable examination correction solution for educational institutions across Africa and internationally.

## Who Is This Project For?

EDU-CORRECT-AI is designed for any institution that evaluates large volumes of written examinations and wants to replace slow, paper-heavy and repetitive correction with a faster, traceable and AI-assisted digital workflow.

### Target Institutions

- **Schools and high schools** — accelerate end-of-term and national examination correction, reduce the workload of teachers and produce results faster.
- **Universities and higher-education institutions** — handle large cohorts, multiple subjects and several examination sessions without multiplying manual correction effort.
- **Training institutes and vocational centers** — automate the assessment of professional and technical examinations while keeping evaluation criteria consistent.
- **National and regional examination bodies** — process examination campaigns at scale, centralize results and keep a complete digital record of the correction process.
- **Private schools, tutoring centers and education organizations** — benefit from the same structured correction workflow without building a dedicated IT department.
- **Teachers and examiners** — spend less time on repetitive scoring, review AI-proposed grades and focus on complex answers and academic decisions.
- **Students** — receive faster feedback and more consistent, criteria-based evaluation.

### What Institutions Gain

| Benefit | What it means in practice |
|---|---|
| **Time savings** | Correction cycles that can take months are compressed into a much shorter, automated and supervised process. |
| **Digital traceability instead of paper** | Grades, statuses, feedback, correction references and history are stored as structured digital records instead of bulky paper archives that consume space and are difficult to search. |
| **Lower human cost** | Fewer hours and fewer people are required for repetitive scoring and grade consolidation, reducing the operational cost of each examination campaign. |
| **Shorter correction duration** | Examinations can be processed in parallel and results consolidated continuously instead of waiting for sequential manual correction. |
| **Fewer human errors** | Structured grading criteria, an independent scoring engine and bounds checking reduce calculation mistakes, inconsistencies and lost or misplaced copies. |
| **Automated correction process** | The workflow — from examination and correction guide to student copies, AI analysis and validated grades — is orchestrated by the platform rather than by spreadsheets and manual handoffs. |
| **Scalability** | The same workflow can handle a growing number of students, subjects and examination sessions without a proportional increase in manual effort. |
| **Better use of teachers' expertise** | Teachers concentrate on reviewing ambiguous answers and validating results instead of spending most of their time on repetitive scoring. |

Paper originals can still be retained according to each institution's policy. The platform adds a structured digital record of the correction process, making results easier to audit, compare and reuse.

> The public demo demonstrates this workflow on a small scale. Large-scale processing, dedicated OCR, scanner integration and institutional deployment are part of the complete solution.

---

## How It Works

The platform is built around a document-to-assessment workflow.

### Examination Correction Workflow

1. **Institution Setup:** the institution registers its filières (options), subjects and coefficients.
2. **User Setup:** administrators, teachers and students are attached to the institution.
3. **Examination Setup:** a teacher creates an examination (subject, date, total marks, status).
4. **Examination Upload:** the examination subject, question file and per-question maximum scores are registered.
5. **Correction Guide:** the official correction guide, expected answers and grading criteria are provided.
6. **Reference Analysis:** the AI provider extracts a structured reference from the correction guide.
7. **Student Submissions:** examination papers are uploaded individually or in batches.
8. **Provider Selection:** an AI provider and multimodal model are selected through configuration.
9. **Document Preparation:** uploaded documents are validated and, for PDFs, rendered to images before analysis.
10. **Multimodal Analysis:** the model interprets the examination, correction guide and student answers.
11. **Structured Results:** the system produces structured assessments with per-question scores, feedback and confidence.
12. **Score Validation:** the independent grading engine checks bounds and consistency, and computes the final score.
13. **Human Review:** teachers review, validate or reject the AI-proposed grade.
14. **Results:** validated grades feed the subject and option (filière) averages for the period.

---

## Features

### 1. Examination & Academic Management

- Institution, teacher, student and administrator management.
- Filières (options), subjects and coefficients (`OptionSubject`).
- Examination creation and lifecycle (`DRAFT`, `PUBLISHED`, `CLOSED`, `ARCHIVED`).
- Examination subject, instructions and question management.
- Correction guides with instructions, rubric, official correction file and structured reference.
- Student submission management, one copy per student and examination.
- Exam grades with review status and per-question details.
- Subject averages and option (filière) averages per academic period.

### 2. Multimodal AI Integration

The platform supports multiple AI providers through a provider-independent integration architecture.

| Provider | Capability |
|---|---|
| Ollama | Local multimodal model inference |
| Kilo Gateway | Access to supported AI models |
| OpenAI | Multimodal AI processing |
| Anthropic Claude | Multimodal document understanding |

A `MockProvider` is also available for deterministic tests, and the provider factory keeps the core business logic independent from any specific AI service.

Provider availability depends on the configured credentials, model capabilities and API access.

### 3. Document Processing, OCR & Computer Vision

The public demo deliberately relies on **direct multimodal analysis**:

- Upload validation for PDF, DOC/DOCX, PNG, JPEG and SVG files (10 MB limit).
- PDF rasterization through poppler's `pdftoppm` (first pages, 120 DPI) before multimodal analysis.
- Original document images sent to a vision-capable model together with the correction reference.

Dedicated document intelligence belongs to the **complete solution**:

- Dedicated OCR and text-extraction pipelines.
- Image acquisition and preprocessing designed for examination papers.
- Handwriting and mathematical content recognition.
- Document segmentation and answer-region extraction.
- Integration with physical document scanners and batch scanning.

### 4. Intelligent Grading

- Evaluation based on official correction guides.
- Analysis of student answers against expected answers and grading criteria.
- Structured AI output validated by Pydantic schemas.
- Independent score calculation with the scoring engine (no LLM involved in arithmetic).
- Bounds and consistency checks on every question and on the total.
- Grade lifecycle: `AI_PROPOSED` → `UNDER_REVIEW` → `VALIDATED` / `REJECTED`.
- Traceability of results, per-question details, feedback and model confidence.
- Human validation before grades are considered final.

### 5. Access Control & Security

- JWT-based authentication and bcrypt password hashing.
- Role-based access for administrators, teachers and students.
- Institution-scoped data and group-based permissions.
- Uploaded files served from a dedicated storage location.
- Secrets and provider credentials kept outside the repository (`.env`).

### 6. Performance & Scalability

The architecture is designed to support larger examination workloads:

- FastAPI application with modular routers and services.
- Long-running correction handled asynchronously through background tasks in the demo.
- Stateless API suitable for horizontal scaling and multiple application instances.
- Separation between API requests and correction processing.
- Containerized deployment with Docker Compose (API + PostgreSQL).
- Configurable AI provider and model per deployment.

Actual throughput depends on deployment resources, provider limits and model performance.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | Python 3.14 |
| Backend Framework | FastAPI, Uvicorn |
| Database | PostgreSQL 16 |
| ORM | SQLAlchemy 2 |
| Database Migrations | Alembic |
| Data Validation | Pydantic |
| Authentication | JWT (PyJWT), passlib/bcrypt |
| Frontend | HTML, CSS, vanilla JavaScript (mobile-first, no build step) |
| AI Integration | Ollama, Kilo Gateway, OpenAI, Anthropic Claude |
| Document Handling | poppler-utils (`pdftoppm`), image uploads |
| Tests & Quality | pytest, ruff, mypy |
| CI/CD | GitHub Actions |
| Containerization | Docker, Docker Compose |

---

## Architecture & Engineering Principles

EDU-CORRECT-AI is designed around modularity, extensibility and separation of responsibilities.

### Core Architectural Components

- **Frontend:** mobile-first static web application served by the API under `/ui`.
- **API Layer:** FastAPI routers for authentication, institutions, users, subjects, options, exams, questions, correction guides, submissions, grades and averages.
- **Business Logic Layer:** services orchestrating correction and averages, plus authentication and permission checks.
- **AI Provider Layer:** provider factory and adapters for OpenAI, Anthropic Claude, Ollama and Kilo Gateway.
- **Document Processing Layer:** upload validation and PDF rasterization in the demo; dedicated OCR and document intelligence in the complete solution.
- **Grading Engine:** pure Python scoring rules and validation, independent of any AI provider.
- **Persistence Layer:** PostgreSQL with SQLAlchemy models and schemas.
- **Migration Layer:** Alembic migrations tracking schema evolution.
- **Containerization Layer:** Dockerfile and Docker Compose for reproducible environments.

### Engineering Principles

- Modular and maintainable architecture.
- Provider-independent AI integration.
- Structured and validated AI outputs.
- Separation between AI evaluation and score calculation.
- Human-in-the-loop assessment.
- Database schema versioning.
- Secure document and credential management.
- Extensible document-processing pipelines.
- Reproducible environments.
- Automated tests, linting and type checking in CI.

---

## Architecture Diagrams

Each diagram is available as a PNG preview and as an editable draw.io source. Click **Open in draw.io** to load the source directly from this repository.

### System Architecture

[![Open in Draw.io](https://img.shields.io/badge/Open%20in%20Draw.io-blue?logo=diagrams.net)](https://app.diagrams.net/?url=https://raw.githubusercontent.com/dazergf/EDU-CORRECT-AI/main/docs/diagrams/system-architecture.drawio)

[![System architecture](docs/diagrams/system-architecture.png)](docs/diagrams/system-architecture.png)

Editable source: [`docs/diagrams/system-architecture.drawio`](docs/diagrams/system-architecture.drawio)

### Correction Workflow

[![Open in Draw.io](https://img.shields.io/badge/Open%20in%20Draw.io-blue?logo=diagrams.net)](https://app.diagrams.net/?url=https://raw.githubusercontent.com/dazergf/EDU-CORRECT-AI/main/docs/diagrams/correction-workflow.drawio)

[![Correction workflow](docs/diagrams/correction-workflow.png)](docs/diagrams/correction-workflow.png)

Editable source: [`docs/diagrams/correction-workflow.drawio`](docs/diagrams/correction-workflow.drawio)

### Correction Sequence

[![Open in Draw.io](https://img.shields.io/badge/Open%20in%20Draw.io-blue?logo=diagrams.net)](https://app.diagrams.net/?url=https://raw.githubusercontent.com/dazergf/EDU-CORRECT-AI/main/docs/diagrams/correction-sequence.drawio)

[![Correction sequence](docs/diagrams/correction-sequence.png)](docs/diagrams/correction-sequence.png)

Editable source: [`docs/diagrams/correction-sequence.drawio`](docs/diagrams/correction-sequence.drawio)

### UML Class Diagram

[![Open in Draw.io](https://img.shields.io/badge/Open%20in%20Draw.io-blue?logo=diagrams.net)](https://app.diagrams.net/?url=https://raw.githubusercontent.com/dazergf/EDU-CORRECT-AI/main/docs/class%20diagram%20%5Buml%20%5D.drawio)

[![UML class diagram](docs/diagrams/class-diagram-uml.png)](docs/diagrams/class-diagram-uml.png)

Editable source: [`docs/class diagram [uml ].drawio`](docs/class%20diagram%20%5Buml%20%5D.drawio)

> The PNG previews are generated from the Draw.io sources. Regenerate them after editing a diagram so the preview and the source stay in sync.

## Demo Preview

The public demo already provides a complete interface, currently in French and mobile-first.

<p align="center">
  <img src="dashboard-after.png" alt="Institution dashboard — onboarding and configuration" width="49%">
  <img src="subjects-current.png" alt="Filières setup — subjects and coefficients" width="49%">
</p>

<p align="center">
  <em>Institution dashboard and filière (option) configuration.</em>
</p>

<p align="center">
  <img src="student-mobile.png" alt="Student space — submit copies, track correction, consult averages" width="320">
</p>

<p align="center">
  <em>Student space — submit copies, follow correction and consult validated averages.</em>
</p>

---

## Project Structure

```text
EDU-CORRECT-AI/
├── backend/
│   ├── ai/               # Provider abstraction, factory and adapters (OpenAI, Claude, Ollama, Kilo, mock)
│   ├── api/              # FastAPI application and routers
│   ├── auth/             # JWT authentication, password hashing and role permissions
│   ├── database/         # SQLAlchemy models, schemas and database configuration
│   ├── scoring/          # LLM-independent grading engine and business rules
│   ├── services/         # Correction orchestration and averages computation
│   ├── evaluateur/       # Reserved for the complete solution
│   ├── files/            # Reserved for advanced document handling
│   └── ocr/              # Reserved for the dedicated OCR pipeline
├── alembic/              # Database migrations
├── frontend/             # Mobile-first static UI (HTML/CSS/vanilla JS)
├── tests/                # Pytest suite (SQLite for fast local runs, PostgreSQL in CI)
├── docs/
│   ├── assets/           # Banner and future documentation assets
│   ├── diagrams/         # Architecture, workflow and sequence PNG previews + editable .drawio sources
│   └── class diagram [uml ].drawio
├── uploads/              # Uploaded documents (local development)
├── Dockerfile
├── docker-compose.yml
├── Makefile
├── pyproject.toml
├── requirements.txt
└── .env.example
```

---

## Getting Started

### Prerequisites

- Git
- Python 3.14 (or Docker, for the containerized setup)
- PostgreSQL 16 (provided by Docker Compose)
- `poppler-utils` for local PDF rasterization (`pdftoppm`)

Depending on your selected AI provider, additional credentials may be required.

### 1. Clone the Repository

```bash
git clone https://github.com/dazergf/EDU-CORRECT-AI.git

cd EDU-CORRECT-AI
```

### 2. Configure Environment Variables

```bash
cp .env.example .env
```

Configure the database connection, AI provider and credentials:

```dotenv
DATABASE_URL=postgresql+psycopg2://educorrect:educorrect-ia@localhost:5432/educorrect_db
AI_PROVIDER=kilo          # openai | claude | ollama | kilo
AI_MODEL=
```

Provider-specific variables (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `KILO_API_KEY`, `OLLAMA_BASE_URL`, ...) are documented in `.env.example`.

Never commit API keys or other secrets to the repository.

### 3. Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

alembic upgrade head
uvicorn backend.api.main:app --reload
```

Or use the Makefile shortcuts:

```bash
make install
make migrate
make run
```

### 4. Run with Docker

```bash
docker compose up --build
```

Docker Compose starts PostgreSQL and the API, runs migrations at startup and mounts the `uploads/` directory. PostgreSQL is exposed on host port `5433`.

### 5. Access the Application

| Service | URL |
|---|---|
| Web application | `http://localhost:8000/ui` |
| API documentation (Swagger UI) | `http://localhost:8000/docs` |
| Health check | `http://localhost:8000/health` |

### Quality Checks

```bash
make lint        # ruff check .
make typecheck   # mypy --explicit-package-bases backend
make test        # pytest
```

### Demo Limits

- Uploads are limited to 10 MB (PDF, DOC/DOCX, PNG, JPEG, SVG).
- PDF analysis currently renders the first pages (up to 6 pages, 120 DPI) through poppler.
- Recognition quality for handwritten or low-quality scans depends on the selected multimodal model.
- AI results are proposed grades (`AI_PROPOSED`) and must be validated by a teacher before being considered final.

---

## Complete Solution & Professional Deployment

The public repository provides a functional demonstration of EDU-CORRECT-AI and its examination correction capabilities.

The complete solution is intended for educational institutions and organizations requiring professional deployment and integration.

Depending on institutional requirements, professional deployments can include:

- Dedicated OCR and document-processing infrastructure.
- Advanced examination-paper image acquisition.
- Integration with physical document scanners.
- Specialized document recognition pipelines.
- Large-scale examination processing infrastructure.
- Integration with existing educational systems.
- Institutional customization and deployment.
- Dedicated technical support.

For access to the complete solution, institutional deployment, custom integrations or collaboration opportunities, please get in touch.

## Responsible AI & Academic Integrity

EDU-CORRECT-AI is designed as an AI-assisted examination correction system.

AI-generated assessments are not automatically equivalent to official academic decisions.

The platform emphasizes:

- Teacher-provided correction guides.
- Transparent grading criteria.
- Structured and traceable evaluations.
- Human review of ambiguous or uncertain cases.
- Independent score calculation.
- Human validation before final academic decisions.

The objective is to assist teachers, not to eliminate their academic responsibility.

## Project Status

**EDU-CORRECT-AI is under active development.**

The public repository serves as a functional demonstration and technical showcase of the platform.

Its architecture and capabilities are designed to evolve as document-processing techniques, multimodal AI models and educational requirements advance.

The complete solution remains available through a separate implementation or customized deployment.

## Why This Project?

EDU-CORRECT-AI brings together several areas of software engineering and artificial intelligence in one practical application:

- Backend and API engineering.
- Multimodal AI integration.
- Document intelligence and OCR roadmap.
- Automated assessment systems.
- Database design and migrations.
- Containerized application development.
- Asynchronous and scalable processing architecture.
- Human-in-the-loop AI design.

It demonstrates the engineering challenges involved in transforming a real-world educational problem into a complete AI-powered software solution.

## Contact & Collaboration

Interested in EDU-CORRECT-AI, AI Engineering, Document Intelligence or educational technology?

For professional collaboration, institutional deployment, customized integrations or access to the complete solution, feel free to get in touch.

**EDU-CORRECT-AI**

*Less time correcting. Faster results. Better examination management.*
