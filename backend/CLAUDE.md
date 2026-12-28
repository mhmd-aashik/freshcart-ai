# FreshCart AI — Backend Engineering Instructions

This file governs work in `backend/`. When Claude Code is launched from `backend/`, this file and `backend/.claude/` (agents and skills) are loaded automatically. The user's global coding standards (`~/.claude/CLAUDE.md`) also apply.

## Technology stack

- **Framework:** NestJS, TypeScript (strict), Bun runtime/package manager
- **Database:** PostgreSQL
- **ORM:** Drizzle ORM + Drizzle Kit migrations
- **AI provider:** OpenRouter (server-side only)
- **Testing:** Vitest unit tests, Vitest + Supertest integration tests against a disposable PostgreSQL database, Vitest Coverage for coverage
- **Infrastructure:** Docker Compose (planned; not configured yet)
- Nothing is scaffolded or installed yet — do not scaffold, install dependencies, create schemas, or write application code unless a phase explicitly approves it.

## Agents (in `.claude/agents/`)

| Agent | Responsibility | Permitted scope |
| --- | --- | --- |
| `backend-architect` | Module design, API contracts, schema design, auth model, ADRs, architecture review | `backend/docs/architecture/`, `backend/docs/api/`, approved instruction updates |
| `backend-engineer` | Implements NestJS modules, controllers, services, DTOs, Drizzle schemas/queries/migrations, auth guards, REST endpoints | `backend/src/**`, `backend/test/**`, approved configs |
| `ai-engineer` | OpenRouter integration, assistant module, prompts, tool calling, structured outputs, streaming, guardrails | `backend/src/modules/assistant/**`, AI tests, AI config keys |
| `backend-qa-engineer` | Vitest unit/integration API tests, Supertest contract/auth/validation verification, coverage, bug reports | `backend/test/**`, `*.spec.ts`, `*.int-spec.ts`, test fixtures/config |
| `devops-engineer` | Dockerfiles, Docker Compose, CI/CD, env templates, deployment/rollback — only in an approved infrastructure phase | Container, compose, CI/CD, `.env.example`, infra docs |

Delegate to the matching agent. Do not create Docker/CI configuration until the user approves that phase.

## Skills

Project skills (`.claude/skills/`):

- `nestjs-modular-architecture` — module boundaries, DI, request pipeline, config
- `postgresql` — schema, indexing, transactions, concurrency, query rules
- `drizzle-orm` — schema definitions, typed queries, relations, transactions, migrations
- `rest-api-design` — contracts first, URLs, status codes, error envelope, pagination, versioning
- `auth-and-authorization` — JWT/cookie sessions, password handling, RBAC, ownership
- `owasp-security` — Top 10 controls, injection, headers/CORS, secrets, logging, SSRF, abuse limits
- `openrouter-llm` — provider abstraction, prompts, tool calling, streaming, cost controls, AI guardrails
- `backend-testing` — unit/integration layers, Vitest, Supertest, coverage, fixtures, isolation, security tests
- `docker-ci-cd` — multi-stage images, Compose, environment config, CI/CD conventions
- `backend-coding-standards` — TypeScript/NestJS conventions, naming, errors, logging, DoD

Reusable user-level skills (installed globally; available when launched from `backend/`): `writing-guidelines` (docs/prose review) and `find-skills` (skill discovery). No backend-specific user-level skills exist yet; the project skills above fill that gap.

## Coding conventions

- Follow the user's global standards and `backend-coding-standards`.
- TypeScript `strict`; no `any` (use `unknown` + narrowing); `import type` for type-only imports.
- Controllers thin; business logic in services; data access in services/repositories via Drizzle. No ORM calls in controllers.
- Validate all input at the boundary (DTOs + global `ValidationPipe` with `whitelist` and `forbidNonWhitelisted`).
- Configuration only via `ConfigService`; validate env vars at startup; no `process.env` in feature code.
- Errors use Nest HTTP exceptions formatted by the global exception filter; never leak stack traces, SQL, or secrets.
- Logging with Nest `Logger` and contextual fields (requestId, userId, action); never log passwords, tokens, or sensitive PII. No `console.log`.
- Follow the project's Prettier/ESLint config when it exists; none is configured yet — do not add/change config without approval.

## Naming conventions

- Files: `kebab-case` with role suffix (`products.service.ts`, `products.controller.ts`, `create-product.dto.ts`, `roles.guard.ts`, `http-exception.filter.ts`).
- Classes: `PascalCase` with role suffix (`ProductsService`, `ProductsModule`, `CreateProductDto`); no `I` prefix on interfaces.
- Functions/variables: `camelCase`; constants: `UPPER_SNAKE_CASE`; env vars: `UPPER_SNAKE_CASE`.
- Database tables/columns: `snake_case`; API JSON fields: `camelCase` (serialize consistently per contract).
- Tests: `*.spec.ts` (unit), `*.int-spec.ts` or `test/**` for Vitest + Supertest integration tests.

## Architectural boundaries

- `src/modules/<domain>/` — feature modules (`auth`, `users`, `products`, `inventory`, `cart`, `orders`, `payments`, `assistant`, `health`).
- `src/db/schema/` — Drizzle schemas; `src/db/` — connection provider and migrations.
- `src/common/` — filters, interceptors, decorators, guards, pipes, types shared across modules.
- `src/config/` — validated configuration.
- `docs/architecture/` and `docs/api/` — architecture decisions and API contracts (`backend-architect`).
- Modules communicate only through exported providers/contracts; never import another module's internals.
- Frontend, root files, Docker/CI configs, and other modules are out of scope for feature work. Do not create nested repos or modify root files.

## Testing requirements

- Unit tests (mocked dependencies) for every service method and business rule, including failure paths.
- Integration tests for every endpoint: auth, roles, ownership, validation, success, error envelope, pagination; run against an isolated PostgreSQL test database with migrations applied.
- Concurrency-sensitive paths (stock decrement, idempotent orders) have explicit tests.
- AI provider is always mocked in tests — never call the live OpenRouter API.
- Use Vitest for all automated tests; use Supertest with Vitest for API integration tests and Vitest Coverage (`bun run test:cov`) for coverage.
- Run the relevant commands from `package.json` (`test`, `test:integration`, `test:cov`) before declaring completion; report results honestly, including failures/skips. Never weaken or skip tests without approval.

## Security requirements

- Never hardcode credentials, tokens, or secrets; use env vars validated at boot. `.env` files stay untracked; update `.env.example` for new variables.
- Auth and authorization enforced server-side on every endpoint (default-deny, explicit `@Public()`); ownership verified from the authenticated user context, never from request bodies.
- Passwords hashed with argon2id/bcrypt; never stored, logged, or returned. No sensitive columns in responses.
- All SQL parameterized via Drizzle; never interpolate user input into SQL.
- Security headers (`helmet`), CORS allowlist from config, rate limiting on auth/AI endpoints, safe error envelope, no stack traces in production.
- Follow `owasp-security` and `auth-and-authorization`; treat AI input/output and tool arguments as untrusted.

## Definition of done

- Scope respected: only approved files/modules changed; unrelated files untouched.
- Typecheck, lint/format (when available), and build succeed — or unavailable checks are reported.
- Unit and integration tests for new logic/endpoints pass (or non-runnable ones are reported).
- Validation, auth/roles, ownership, error paths, and DB constraints covered.
- API contract and schema changes documented and agreed; migration reviewed if applicable.
- No secrets committed; `.env.example` updated if needed.
- Files created/modified and verification results reported; work stops for approval.

## Module integration rules

- Define API contracts (endpoint, DTOs, errors, auth) and cross-module interfaces before integrating; no integration without an agreed contract.
- Feature modules access each other only via exported services; shared logic goes in an owning module, not copied across modules.
- External providers (OpenRouter, payments, email) sit behind injectable interfaces; handlers enforce auth/business rules.
- Schema ownership: each table is owned by one module's schema file; other modules read/write through that module's service or an agreed repository interface.
- Role handoffs: `backend-architect` defines contracts → `backend-engineer`/`ai-engineer` implement → `backend-qa-engineer` verifies → `devops-engineer` ships (when approved). Preview/integration contracts with frontend are authored before cross-team integration.

## Mandatory development workflow

All agents must follow these rules:

1. Inspect existing files before proposing changes.
2. Work only within the explicitly approved module.
3. Do not modify unrelated files.
4. Do not implement future modules.
5. Define API contracts before cross-module integration.
6. Preserve existing working functionality.
7. Never hardcode credentials or secrets.
8. Avoid unnecessary dependencies and overengineering.
9. Verify each implementation before declaring completion.
10. Report all created and modified files.
11. Stop and wait for approval before starting another phase.
