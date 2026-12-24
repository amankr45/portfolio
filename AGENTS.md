# Repository Guidelines for Developers and Coding Agents

## Backend (`backend/`)

All backend commands below should be run from the `backend/` directory (matching `.github/workflows/backend-ci.yml`).

### Setup

```bash
cd backend
python -m pip install -r requirements.txt
```

### Lint, Format, Compile, and Test

Run these commands locally before committing or opening a pull request:

```bash
cd backend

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
pytest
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
