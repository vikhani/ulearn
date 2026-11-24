# Project Structure

```
backend/              Spring Boot API (Gradle, Java 21, Postgres + Flyway)
  src/main/java/      Capability packages (accounts, catalog, progress, common, config)
  src/main/resources/ Config, Flyway migrations, static assets
  src/test/java/      Unit and integration tests
frontend/             React 19 + TypeScript SPA (Vite)
  src/                App source
  public/             Static assets served as-is
tests/                Playwright end-to-end specs
scripts/              Setup, build, test, lint, run, clean, dev helpers
docs/                 Development guide, ADRs, API docs, agent docs
openspec/             Specifications and change proposals
.github/              CI workflows, CodeQL, Dependabot, PR template
```