# ulearn — project summary

`ulearn` turns YouTube playlists into structured, trackable, shareable study courses. It is a single
monorepo: a Java 21 / Spring Boot backend (capability packages, PostgreSQL + Flyway), a React 19 +
TypeScript + Vite frontend (TanStack Query, Tailwind + shadcn/ui), Docker Compose, and GitHub Actions
CI. The backend already implements accounts (interim HTTP Basic), the course catalog (playlist
snapshots + YouTube resolution + re-sync), and progress tracking (embedded-player heartbeats + manual
marks). This plan completes the remaining product: goals & study plans, compilations, sharing, a full
frontend, and re-sync — delivered as 32 vertical-slice tasks.

## Main features

- **Auth shell** — Basic-auth sign in/out, guarded routes, session persistence.
- **Courses** — list, add-by-URL, detail with ordered lessons, re-sync.
- **Study & progress** — embedded YouTube player with heartbeat-driven automatic progress and manual
  mark/clear (including unavailable lessons).
- **Goals & plans** — one goal per course and one study plan per course with derived pace and
  on-track / ahead / behind / completed status.
- **Compilations** — group owned courses into an ordered bundle with weighted progress.
- **Sharing** — hashed, revocable share links, visibility controls, and an anonymous read-only view
  (contents only, never progress).

## Key user flows

FLOW-1 sign in/out · FLOW-2 add a course · FLOW-3 study a lesson · FLOW-4 manual progress ·
FLOW-5 goal & plan · FLOW-6 compilation · FLOW-7 share & public view · FLOW-8 re-sync.

## Key requirements

- Ownership derived server-side; foreign/missing resources return 404; `application/problem+json` errors.
- New backend capabilities (`plans`, `compilations`, `sharing`) talk only through `.api` packages
  (ArchUnit); migrations V5–V7.
- Share tokens are ≥128-bit random, stored hashed, revocable; public view excludes progress and owner data.
- Interim Basic auth stays (ADR-0008); multi-user accounts and the scheduled catalog jobs are Backlog.
- Quality gates unchanged: backend JaCoCo ≥ 80% + PIT + Checkstyle/Spotless/ArchUnit; frontend Vitest
  ≥ 80%; one Playwright spec per flow plus a full walkthrough.

## Task list

32 tasks across 7 milestones, in `.agent/tasks.json` (array order = priority). Run order: TASK-1
(prerequisites) first; each flow ends with an `assembly` and an `e2e` task; TASK-32 is the full
walkthrough. See `.agent/prd/PRD.md` and `.agent/prd/PREREQUISITES.md`.
