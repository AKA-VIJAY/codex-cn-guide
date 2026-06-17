# Project guide

## Project structure

- `src/`: application code
- `tests/`: automated tests
- `docs/`: project documentation

## Commands

- Install: `npm install`
- Test: `npm test`
- Lint: `npm run lint`
- Build: `npm run build`

## Coding rules

- Keep public APIs backward compatible.
- Prefer existing project patterns and helper functions.
- Add or update tests for bug fixes.
- Keep changes focused on the requested task.

## Safety

- Do not commit secrets, API keys, tokens, or production data.
- Do not edit generated files unless the task explicitly requires it.
- Ask before destructive data operations, migrations, or permission changes.

## Final response expectations

- Summarize changed files.
- Report verification commands and results.
- Call out remaining risk or skipped checks.
