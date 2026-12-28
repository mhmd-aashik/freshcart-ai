---
name: backend-testing
description: Backend testing conventions for FreshCart AI. Use when writing or reviewing unit tests, integration tests, or end-to-end API tests for NestJS services, controllers, Drizzle queries, guards, or AI providers.
---

# Backend Testing

Testing follows the NestJS/Jest conventions unless the project adopts another runner (e.g. `bun test`); check `package.json` before adding config.

## Test layers

| Layer | Scope | Location | Speed |
| --- | --- | --- | --- |
| Unit | Services, pure logic, pipes, guards, mappers | colocated `*.spec.ts` | fast, mocked deps |
| Integration | Module + real database / HTTP via Supertest | `test/integration/` or `*.int-spec.ts` | medium, disposable Postgres |
| E2E / API contract | Full app process, auth flows, critical journeys | `test/` with `*.e2e-spec.ts` | slower, sequential |

- Every new service method or business rule has unit tests covering success and failure paths.
- Every new endpoint has an integration test covering authentication, validation errors, success response, and ownership/role rules.
- Critical flows (register/login, product management, cart → order, assistant endpoint) have e2e coverage.

## Unit tests

- Use Nest's `Test.createTestingModule` with providers mocked (`useValue`, `jest.fn()` / `mock()`). Never hit a real database or network in unit tests.
- Test behavior through the public API of the class, not private methods.
- Structure tests as Arrange–Act–Assert. Names describe behavior: `should throw ConflictException when stock is insufficient`.
- Use factories/builders for test data; keep fixtures deterministic and minimal.
- Mock external providers at the interface boundary (`AI_PROVIDER`, repositories, `ConfigService`).
- Test error paths: thrown Nest exceptions, validation edge cases (empty, too long, wrong type, missing fields), boundary values.

## Integration tests

- Boot the relevant Nest module with a real PostgreSQL test database (e.g. docker-compose service or Testcontainers); apply migrations once per run.
- Isolate state per test: wrap each test in a transaction that rolls back, or truncate tables between tests. Never run tests against a shared or production database.
- Use Supertest (`request(app.getHttpServer())`) for HTTP behavior. Include a global validation pipe matching production config so validation is tested realistically.
- Fixed seeds/fixtures live in `test/fixtures/`.
- Assert on status code and response body shape (contract), and on persisted database state when relevant.
- Test concurrency-sensitive paths (stock decrement, duplicate order idempotency) with explicit tests.

## Auth and security tests

- For each protected endpoint: unauthenticated → `401`, wrong role → `403`, another user's resource → `404`/`403` per contract.
- Verify password hashes never appear in responses; verify validation rejects unknown fields.
- Verify rate-limited endpoints return `429` when the throttle is exceeded (with overridden limits in tests).
- Mock the AI provider; add tests for provider timeout/error mapping and invalid tool arguments.

## Quality requirements

- No skipped or `.only` tests left in committed code; a disabled test requires approval and an issue reference.
- Tests are independent and order-agnostic; no arbitrary sleeps (`setTimeout`) — await proper signals.
- Keep coverage meaningful: target high coverage on services and guards; do not write trivial tests just to raise numbers. Enforce thresholds only if configured in the project.
- Run the relevant test command from `package.json` (e.g. `bun run test`, `bun run test:e2e`) before declaring completion; report results honestly, including failures or tests not run.
- CI runs unit and integration suites with `--runInBand`/`--ci` as appropriate for e2e database tests.
