---
name: backend-testing
description: Backend testing conventions for FreshCart AI. Use when writing or reviewing Vitest unit tests, Vitest + Supertest integration tests, coverage configuration, fixtures, NestJS services, controllers, Drizzle queries, guards, or AI providers.
---

# Backend Testing

Vitest is the only automated test runner for FreshCart AI backend tests. Unit
tests are colocated `*.spec.ts` files; API integration tests live in `test/` as
`*.int-spec.ts` and use Vitest with Supertest against PostgreSQL. Coverage uses
`@vitest/coverage-v8`.

## Test layers

| Layer | Scope | Location | Notes |
| --- | --- | --- | --- |
| Unit | Services, pure logic, pipes, guards, mappers | colocated `*.spec.ts` | fast, mocked dependencies |
| Integration / API contract | Nest module + real PostgreSQL + HTTP via Supertest | `test/**/*.int-spec.ts` | evidence of real auth/session/validation behavior |

- Every new service method or business rule has unit tests covering success and
  failure paths.
- Every new endpoint has a Vitest + Supertest integration test covering
  authentication, validation errors, success response, and ownership/role rules.
- Critical API flows (register/login, roles, cart, orders, assistant endpoint)
  have integration coverage; complete browser journeys are manually verified in
  the frontend.

## Unit tests

- Use Vitest imports (`describe`, `it`, `expect`, `vi`) from `vitest`; use
  `vi.fn()` for mocks.
- Use Nest's `Test.createTestingModule` with providers mocked via `useValue`.
  Never hit a real database or network in unit tests.
- Test behavior through the public API of the class, not private methods.
- Structure tests as Arrange–Act–Assert. Names describe behavior: `should throw ConflictException when stock is insufficient`.
- Use factories/builders for test data; keep fixtures deterministic and minimal.
- Mock external providers at the interface boundary (`AI_PROVIDER`, repositories,
  `ConfigService`).
- Test error paths: thrown Nest exceptions, validation edge cases (empty, too
  long, wrong type, missing fields), boundary values.

## Integration tests

- Run with `bun run test:integration` (`vitest.integration.config.mts`), which
  loads the local env for `DATABASE_URL`; use a disposable test database where
  possible and never point tests at production.
- Boot the relevant Nest module with a real PostgreSQL database, apply migrations
  once per run, and isolate state per test (transaction rollback, cleanup of
  test data, or truncation).
- Use Supertest (`request(app.getHttpServer())`) with Vitest for HTTP behavior.
  Include the global validation pipe matching production config.
- Fixed seeds/fixtures live in `test/fixtures/`.
- Assert on status code and response body shape (contract), and on persisted
  database state when relevant.
- Test concurrency-sensitive paths (stock decrement, duplicate order idempotency)
  explicitly.

## Auth and security tests

- For each protected endpoint: unauthenticated → `401`, wrong role → `403`,
  another user's resource → `404`/`403` per contract.
- Verify password hashes never appear in responses; verify validation rejects
  unknown fields.
- Verify rate-limited endpoints return `429` when the throttle is exceeded.
- Mock the AI provider; add tests for provider timeout/error mapping and invalid
  tool arguments.

## Coverage

- Run `bun run test:cov` (`vitest run --coverage`) and report results honestly.
- Keep meaningful coverage on services, guards, validation, and auth logic; do
  not write trivial tests just to raise numbers.
- Enforce thresholds only if configured in the project.

## Quality requirements

- No skipped or `.only` tests left in committed code; a disabled test requires
  approval and an issue reference.
- Tests are independent and order-agnostic; no arbitrary sleeps (`setTimeout`) —
  await proper signals.
- Use Vitest only for automated testing; do not introduce Jest, Cypress,
  Playwright, or another runner.
- Run the relevant test commands from `package.json` (`test`,
  `test:integration`, `test:cov`) before declaring completion; report results
  honestly, including failures or tests not run.
