# AGENTS.md

This repository contains a React + Vite frontend (`frontend/`) and a Python FastAPI backend (`backend/`).

## Local Verification Commands

Run these commands locally before pushing changes so local verification matches GitHub Actions CI.

### Frontend (`frontend/`)

Matches `.github/workflows/frontend-ci.yml` (Node.js 24):

```bash
cd frontend
npm ci
npm run lint
npm test
npm run build
```

- `npm ci` installs dependencies strictly from `frontend/package-lock.json`.
- `npm run lint` runs `eslint .` using `frontend/eslint.config.js`.
- `npm run build` runs `vite build` using `frontend/vite.config.js`.

### Backend (`backend/`)

Matches `.github/workflows/backend-ci.yml` (Python 3.13 + PostgreSQL 16):

```bash
# Validate Docker Compose configuration from the repository root
POSTGRES_USER=ci_user POSTGRES_PASSWORD=ci_password docker compose config -q

cd backend
python -m pip install -r requirements.txt
python -m compileall -q app tests

# Fast local run (defaults DATABASE_URL to sqlite:///./test.db when unset)
DEBUG=false SEED_DATABASE_ON_STARTUP=false pytest --cov=app --cov-report=term-missing --cov-report=xml:coverage.xml

# Full CI-equivalent run against PostgreSQL 16 with Alembic migrations
DATABASE_URL=postgresql+psycopg://portfolio_test:portfolio_test_password@127.0.0.1:5432/portfolio_test \
  DEBUG=false SEED_DATABASE_ON_STARTUP=false alembic upgrade head
DATABASE_URL=postgresql+psycopg://portfolio_test:portfolio_test_password@127.0.0.1:5432/portfolio_test \
  DEBUG=false SEED_DATABASE_ON_STARTUP=false pytest --cov=app --cov-report=term-missing --cov-report=xml:coverage.xml
```

## CI Workflows

- `.github/workflows/frontend-ci.yml` (`Frontend CI` / `Build & Lint Frontend`): Runs on every push to `main`, every `pull_request`, and `workflow_dispatch`.
- `.github/workflows/backend-ci.yml` (`Backend CI` / `Test Backend`): Runs on every push to `main`, every `pull_request` (no `paths` filter), and `workflow_dispatch`.
