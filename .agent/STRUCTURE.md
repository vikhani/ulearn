# Project Structure

```
backend/              Spring Boot API (Gradle, Java 21, Postgres + Flyway)
  src/main/java/      Capability packages (accounts, catalog, progress, plans, compilations, sharing, common, config)
  src/main/resources/ Config, Flyway migrations, static assets
  src/test/java/      Unit and integration tests
frontend/             React 19 + TypeScript SPA (Vite)
  src/app/            Route declarations and app wiring
  src/components/ui/  shadcn/ui primitives
  src/features/      Feature modules (auth, courses, progress, plans, compilations, sharing)
  src/lib/            Shared frontend helpers
  src/shared/api/     Typed API client and error mapping
  src/shared/auth/    Session auth store
  src/shared/layout/  App shell, navigation, not-found and error boundaries
  src/test/           Vitest setup
  public/             Static assets served as-is
tests/                Playwright end-to-end specs
  support/            Shared e2e helpers (repo env loading, bootstrap credentials)
scripts/              Setup, build, test, lint, run, clean, dev helpers
docs/                 Development guide, ADRs, API docs, agent docs
openspec/             Specifications and change proposals
.github/              CI workflows, CodeQL, Dependabot, PR template
```
