# Proposal

## Why

The Playwright suite under `tests/` covers the full user flows (auth, adding courses, study, plans, compilations, sharing), but nothing runs it in CI. The `frontend` job only lints, runs Vitest, and builds, so a regression in how the built frontend talks to the backend is only caught locally. Issue #64 asks for a free, secretless `e2e` CI job.

## What Changes

- Add an `e2e` job to `.github/workflows/ci.yml` that starts a `postgres:16` service, boots the backend on the `stub` profile with a dummy `YOUTUBE_API_KEY` and the bootstrap credentials, builds and serves the frontend, installs Chromium, and runs `npx playwright test`.
- Teach the existing `changes` classifier an `e2e` path filter so the job runs only when the paths it depends on change.
- Use only free GitHub-hosted runners and service containers; no repository secrets.
- Document the `e2e` job in the `docs/development.md` CI table and required-checks list.

## Capabilities

### New Capabilities

- `build-and-delivery`: CI runs the Playwright end-to-end suite on a free, secretless job gated by the change classifier, and reports its result as a required check.

## Impact

- `.github/workflows/ci.yml`
- `docs/development.md`
- No application code or runtime behavior changes.
