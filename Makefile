.PHONY: install lint typecheck test migrate run docker

install:
	python3 -m venv .venv
	.venv/bin/pip install -r requirements.txt

lint:
	.venv/bin/ruff check .

typecheck:
	.venv/bin/mypy --explicit-package-bases backend

test:
	.venv/bin/pytest

migrate:
	.venv/bin/alembic upgrade head

run:
	.venv/bin/uvicorn backend.api.main:app --reload

docker:
	docker compose up --build
