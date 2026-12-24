# AGENTS.md

This repository contains a React + Vite frontend (`frontend/`) and a Python FastAPI backend (`backend/`).

## Local Verification Commands

Run these commands locally before pushing changes so local verification matches GitHub Actions CI.

### Frontend (`frontend/`)

Matches `.github/workflows/frontend-ci.yml` (Node.js 22):

```bash
cd frontend
npm ci
npm run lint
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

# Lint (strict mode, matches CI)
ruff check app tests

# Auto-fix safe lint issues
ruff check --fix app tests

# Check formatting (strict mode, matches CI)
ruff format --check app tests

# Apply formatting
ruff format app tests

# Bytecode compile check (matches CI)
python -m compileall -q app tests

# Run test suite (matches CI)
DATABASE_URL=sqlite:///./test.db DEBUG=false SEED_DATABASE_ON_STARTUP=false pytest
```

### Pre-commit Hooks

Install and run pre-commit hooks from the repository root:

```bash
pip install pre-commit
pre-commit install

# Run hooks on all files
pre-commit run --all-files
```

### Git Blame Ignore Revs

To ignore the bulk Ruff formatting commit in `git blame`:

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## CI Workflows

- `.github/workflows/frontend-ci.yml` (`Frontend CI` / `Build & Lint Frontend`): Runs on every push to `main`, every `pull_request`, and `workflow_dispatch`.
- `.github/workflows/backend-ci.yml` (`Backend CI` / `Test Backend`): Runs on pushes to `main` and pull requests touching `backend/**`, `docker-compose.yml`, `.pre-commit-config.yaml`, or `.github/workflows/backend-ci.yml`, as well as `workflow_dispatch`.
