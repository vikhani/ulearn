# Prerequisites

Environment file for this repo is `.env` (gitignored), created from `.env.example`. It is the
single source of runtime configuration for backend and frontend; there is no separate `.env.local`.
Never write real secret values into this ledger — only names and status.

| ID | Item | Why needed | Tier | Owner | How to verify | Status | Approved |
|----|------|------------|------|-------|---------------|--------|----------|
| P-1 | `YOUTUBE_API_KEY` in `.env` | Live playlist resolution in the catalog capability | required | user | `curl "https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf&key=$YOUTUBE_API_KEY"` returns 200 | provided | 2026-11-24 |
| P-2 | Runtime: Java 21, Node 22, Docker | Build/run backend, frontend, and Testcontainers Postgres | required | agent | `java -version`, `node -v`, `docker info` all succeed | planned | 2026-11-24 |
| P-3 | PostgreSQL via `docker compose up -d db` | Application storage for local run and e2e | required | agent | `docker compose up -d db` then `docker compose ps` shows db healthy | planned | 2026-11-24 |
| P-4 | Bootstrap test user (`BOOTSTRAP_USERNAME`/`BOOTSTRAP_PASSWORD`) | Authentication for e2e and smoke tests | required | agent | `curl -u "$BOOTSTRAP_USERNAME:$BOOTSTRAP_PASSWORD" http://localhost:8080/api/account` returns 200 | provided | 2026-11-24 |
| P-5 | Playwright Chromium + system deps | Frontend e2e specs | required | agent | `npx playwright install --with-deps chromium` then a trivial spec passes | planned | 2026-11-24 |
| P-6 | Tailwind CSS + shadcn/ui dependencies | Frontend UI implementation | required | agent | `cd frontend && npm install` succeeds; `npm run build` succeeds | planned | 2026-11-24 |
| P-7 | ShedLock dependency and lock table | Single-instance-safe scheduled jobs (Backlog) | deferred | agent | when built: `./gradlew build` succeeds with ShedLock on the classpath | deferred | 2026-11-24 |
| P-8 | `stub` Spring profile with fixture playlists | Deterministic, quota-free e2e for course flows | required | agent | backend boots with `--spring.profiles.active=stub`; adding a course resolves from fixtures without YouTube | provided | 2026-11-24 |
| O-1 | Brand logo / colors / fonts / copy | UI polish | optional | user | defaults: existing CSS tokens, system font stack, text wordmark | provided | 2026-11-24 |

## Resolved gaps

- P-1: user supplied a real YouTube Data API key in `.env`. If it is ever absent, the backend fails
  fast (`YouTubeProperties` is `@NotBlank`); the `stub` profile (P-8) keeps automated tests independent
  of it.

## Deferred

- P-7 (ShedLock): the scheduled catalog jobs that need it were deferred to the PRD Backlog on
  2026-11-24. No task sets it up in this run; re-activate the row when the jobs are scheduled.

## Notes

- `.env` is the environment file; it is gitignored and must never be committed. `.env.example` lists
  every variable name for fresh checkouts.
- Optional tier O-1 resolved to defaults per the approval on 2026-11-24.
