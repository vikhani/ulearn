# Tasks

## 1. Change detection

- [x] 1.1 Add an `e2e` filter and output to the `changes` job in `.github/workflows/ci.yml` covering `backend/**`, `frontend/**`, `tests/**`, `playwright.config.ts`, `package.json`, `package-lock.json`, and `.github/workflows/ci.yml`; verify the workflow parses.
- [x] 1.2 Gate the new `e2e` job on `if: needs.changes.outputs.e2e == 'true'`; verify a docs-only change skips it and a source change runs it.

## 2. e2e job

- [x] 2.1 Add a `postgres:16` service with a `pg_isready` health check and a wait step so the backend never starts against a cold database.
- [x] 2.2 Boot the backend on the `stub` profile with a dummy `YOUTUBE_API_KEY` and the bootstrap credentials, build and serve the frontend, install Chromium (`npx playwright install --with-deps chromium`), and run `npx playwright test`.
- [x] 2.3 Inline `DB_URL`, `DB_*`, `BOOTSTRAP_*`, `YOUTUBE_API_KEY`, `VITE_API_BASE_URL`, and `CORS_ALLOWED_ORIGINS` as job env; no repository secrets.
- [x] 2.4 Make a failing spec fail the job (no `continue-on-error`), and upload the Playwright HTML report on failure.

## 3. Documentation

- [x] 3.1 Add an `e2e` row to the CI table in `docs/development.md` and note the job in the required-checks list.

## 4. Verification

- [x] 4.1 Run `openspec validate --changes --strict`, `make lint`, and `actionlint .github/workflows/ci.yml`; verify all pass.
- [x] 4.2 Smoke-run the same commands locally where practical (`npm run build`, backend boot on the stub profile).
- [x] 4.3 Run the backend code-reviewer subagent against the diff and resolve its findings.
- [x] 4.4 Open a pull request that closes #64 and leave it for a human to merge.
