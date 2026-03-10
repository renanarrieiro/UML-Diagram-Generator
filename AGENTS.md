# Repository Guidelines

## Project Structure & Module Organization
Core application logic lives in `app.py` (Flask routes plus PlantUML parsing/generation helpers). HTML templates are in `templates/` (`index.html` is the main UI), and frontend assets are in `static/` (`style.css`, `script.js`). Keep experimental files and manual artifacts in `debug/` only; do not couple runtime code to that directory.

## Build, Test, and Development Commands
- `python -m venv .venv` creates the local virtual environment.
- `.venv\Scripts\Activate.ps1` activates the environment on PowerShell.
- `pip install -r requirements.txt` installs Flask and Werkzeug dependencies.
- `python app.py` runs the development server (default: `http://localhost:5000`).
- `pytest` runs tests once a test suite is added.

Use Python 3.8+ as documented in `README.md`.

## Coding Style & Naming Conventions
Follow PEP 8 with 4-space indentation and readable function names in `snake_case` (for example, `parse_plantuml_code`). Keep route handlers focused on request/response flow and move parsing or formatting logic into helper functions. In JavaScript, prefer `camelCase` for variables/functions and keep DOM logic in `static/script.js`. Use descriptive file names and avoid abbreviations in new modules.

## Testing Guidelines
There is currently no committed test suite. Add tests under `tests/` using `pytest`:
- File naming: `test_<feature>.py`
- Test naming: `test_<expected_behavior>`
- Prioritize parser behavior (`parse_plantuml_code`), diagram generation, and route-level JSON responses.

When fixing bugs, include a regression test for the failing case.

## Commit & Pull Request Guidelines
Current history is minimal (`Add files via upload`), so adopt clear, imperative commit messages going forward, such as:
- `feat: support async return arrow parsing`
- `fix: handle empty diagram payload`

For pull requests:
- Explain what changed and why.
- Link related issues/tasks when available.
- Include screenshots or sample PlantUML input/output for UI or parsing changes.
- Confirm local run steps and tests executed.

## Security & Configuration Tips
Do not commit secrets, API keys, or environment-specific credentials. Keep dependency versions pinned in `requirements.txt`, and validate/escape user-provided diagram content before extending rendering features.
