---
name: docker-ci-cd
description: Docker and CI/CD conventions for FreshCart AI backend. Use when planning or writing container images, Docker Compose services, CI pipelines, environment configuration, health checks, or deployment workflows.
---

# Docker and CI/CD

Docker and CI/CD configuration is introduced only in the approved phase. These are the conventions for when that work begins.

## Container image conventions

- Multi-stage `Dockerfile`: `builder` (install with frozen lockfile, build) → `runtime` (minimal, production dependencies only).
- Base on the official Bun image matching the project's Bun version (`oven/bun:<version>-slim` or distroless equivalent if approved). Pin major/minor, not floating `latest`.
- Run as a non-root user in the runtime stage.
- Copy only what is needed: built `dist/`, `package.json`, lockfile, production `node_modules`. Use a `.dockerignore` excluding `.git`, `node_modules`, `.env*`, tests, coverage, docs.
- No secrets in images or build args. Runtime config comes from environment variables.
- Add a `HEALTHCHECK` hitting the API health endpoint.
- Set `NODE_ENV=production`; use `dumb-init`/signal handling or Bun's proper SIGTERM behavior so the process shuts down gracefully.
- Do not run database migrations automatically inside the image build. Run them as an explicit deploy/release step (or documented entrypoint command) so failures are visible and controlled.

## Docker Compose (local development)

- Compose services planned: `db` (PostgreSQL with persistent named volume), `api`, and optionally `pgadmin`/`mailpit` in dev-only profiles.
- Pin the PostgreSQL image version; configure healthcheck (`pg_isready`) and `depends_on: condition: service_healthy` for the API.
- Local credentials come from an untracked `.env` (documented in `.env.example`); never commit real secrets.
- Mount source code for hot reload in a dev override (`docker-compose.override.yml`), not in production configs.
- Expose only necessary ports, bound to localhost where possible.
- Compose is for local development and integration testing. Production orchestration/deployment is decided in a later phase.

## Environment configuration

- Provide `.env.example` listing every required variable with placeholder values and comments.
- Validate env vars at API startup (`ConfigModule` schema); fail fast on missing/invalid values.
- Secrets are stored in the platform's secret manager/CI secret store, injected as env vars at runtime, never baked into images or committed.

## CI pipeline conventions

- Trigger on pull requests and pushes to the default branch.
- Jobs:
  1. Install with frozen lockfile (`bun install --frozen-lockfile`).
  2. Lint and formatting check.
  3. Typecheck (`tsc --noEmit`).
  4. Unit tests.
  5. Vitest + Supertest integration tests against a PostgreSQL service container (with migrations applied).
  6. Build the application and Docker image.
- Cache Bun's install cache keyed on the lockfile; do not cache build outputs across unrelated branches.
- Fail the pipeline on lint, type, or test failures; no `continue-on-error` on quality gates.
- Use minimal `permissions` for workflow tokens; pin third-party actions to commit SHAs or major versions per policy.

## CD and deployment conventions

- Build one immutable image per commit, tagged with the commit SHA (and release tag); deploy that exact digest to each environment.
- Environments: development/staging → production, with production deploys gated by approval.
- Run migrations as a pre-deploy job against the target database; make them backward-compatible (expand/contract) for zero-downtime when possible.
- Post-deploy health check verifies `/api/v1/health`.
- Rollback = redeploy the previous image digest; migrations that break backward compatibility require a rollback plan.
- Never deploy from a developer machine; no secrets in workflow logs (`::add-mask::` or secret store).

## Verification

- Build the image locally and run it with env vars before merging Dockerfile changes.
- `docker compose config` validates compose files; `docker compose up` smoke test for local changes.
- CI workflow changes are validated on a branch; report any steps that could not run locally.
