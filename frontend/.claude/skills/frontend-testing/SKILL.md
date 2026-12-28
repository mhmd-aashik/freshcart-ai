---
name: frontend-testing
description: Frontend testing conventions for FreshCart AI. Use when writing or reviewing Vitest unit/component tests, React Testing Library tests, coverage configuration, mocking boundaries, or planning manual browser verification.
---

# Frontend Testing

Vitest is the only automated test runner for FreshCart AI. Frontend component and
unit tests use Vitest with React Testing Library and jsdom. Complete user
journeys that depend on real browser behavior are verified manually.

## Configuration

- Runner/config: `vitest.config.mts` (`environment: "jsdom"`, `@` alias, coverage v8).
- Setup: `vitest.setup.ts` (jest-dom matchers, RTL cleanup).
- Test files: colocated `*.test.ts` / `*.test.tsx` under `src/`.
- Commands (from `frontend/`):
  - `bun run test` — run once
  - `bun run test:watch` — watch mode
  - `bun run test:cov` — coverage report (`coverage/`)
- Do not add Jest, Cypress, Playwright, or another test runner without approval.

## Test layers

| Layer | Scope | Location | Notes |
| --- | --- | --- | --- |
| Unit | Pure logic, validation schemas, error mapping, config, server helpers | colocated `*.test.ts` | fast, mocked boundaries |
| Component | Forms, inputs, indicators, buttons, session status | colocated `*.test.tsx` | React Testing Library + user-event |
| Backend API integration | NestJS endpoints, auth, roles, validation | `backend/test/**/*.int-spec.ts` | Vitest + Supertest + PostgreSQL |
| Manual browser verification | Full journeys, cookies, CORS, SSR redirects, responsive/theme/a11y visuals | browser | documented checklist |

## Writing component tests

- Render with `@testing-library/react`; interact with `userEvent.setup()`.
- Prefer accessible queries: `getByRole`, `getByLabelText`, `getByText`. Use
  `data-slot` only when a role/label query is impractical.
- Assert user-visible behavior and accessible state (`aria-invalid`,
  `aria-describedby`, roles, disabled/loading labels) rather than CSS classes.
- Use `findBy*` / `waitFor` for async validation and submissions; never use
  arbitrary sleeps or timers.
- Cleanup is automatic via `vitest.setup.ts`; do not leak state between tests.
- Remember persistent live regions may mirror visible messages; exclude
  `.sr-only` when asserting the visible form message.

## Mocking boundaries

- Mock Better Auth client at `@/lib/auth/auth-client` without mocking the form
  behavior under test.
- Mock Next.js boundaries (`next/navigation`, `next/headers`, `next/link` when
  needed) rather than importing the router runtime.
- Use `vi.hoisted()` for shared mocks referenced inside `vi.mock()` factories.
- Stub network calls with `vi.stubGlobal("fetch", ...)` and return realistic
  response objects; restore with `vi.unstubAllGlobals()` / `vi.unstubAllEnvs()`.
- Never mock the logic under test; never log passwords, tokens, or PII.

## Coverage

- Use `@vitest/coverage-v8`; run `bun run test:cov` and report results honestly.
- Meaningful coverage targets include validation schemas, auth error mapping,
  form/container behavior, server-side session helpers, and shared auth logic.
- Do not write trivial tests just to raise percentages; enforce thresholds only
  when configured.

## Manual browser verification

Verify complete journeys in a browser against the running frontend and backend
(see `docs/testing.md` for the checklist): registration/login/logout with real
HTTP-only cookies, session persistence after refresh, protected route redirects,
admin/customer access, duplicate/invalid/rate-limit messages, responsive
breakpoints, light/dark themes, keyboard navigation, and visible focus states.

Browser-specific behavior that jsdom/Vitest cannot reproduce reliably:
real cookie jar across origins, CORS preflight, SSR/hydration streaming,
layout/contrast/axe checks, and full navigation flows.

## Quality requirements

- Tests are deterministic and independent; no `.only` or skipped tests without
  approval.
- Remove unused imports/variables; follow `frontend-coding-standards`.
- Run `bun run test`, `bun run lint`, `bun run typecheck`, and `bun run build`
  before declaring completion and report exact outcomes.
