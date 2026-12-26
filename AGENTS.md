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

Matches `.github/workflows/backend-ci.yml` (Python 3.13):

```bash
cd backend
python -m pip install -r requirements.txt
python -m compileall -q app tests
DATABASE_URL=sqlite:///./test.db DEBUG=false SEED_DATABASE_ON_STARTUP=false pytest
```

## CI Workflows

- `.github/workflows/frontend-ci.yml` (`Frontend CI` / `Build & Lint Frontend`): Runs on every push to `main`, every `pull_request`, and `workflow_dispatch`.
- `.github/workflows/backend-ci.yml` (`Backend CI` / `Test Backend`): Runs on pushes to `main` and pull requests touching `backend/**`, `docker-compose.yml`, or `.github/workflows/backend-ci.yml`, as well as `workflow_dispatch`.
