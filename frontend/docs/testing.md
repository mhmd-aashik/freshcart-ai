# Frontend Testing Strategy

Vitest is the only automated test runner for FreshCart AI. Frontend unit and
component tests use Vitest with React Testing Library, jsdom, and
`@testing-library/user-event`. Vitest Coverage (`@vitest/coverage-v8`) reports
coverage. Backend API integration tests use Vitest with Supertest. Complete user
journeys and browser-specific behavior are verified manually in a browser.

## Commands

From `frontend/`:

```bash
bun run test       # Vitest unit/component tests (single run)
bun run test:watch # watch mode
bun run test:cov   # coverage report written to coverage/
bun run lint
bun run typecheck
bun run build
```

From `backend/`:

```bash
bun run test             # Vitest unit tests
bun run test:integration # Vitest + Supertest integration tests (PostgreSQL)
bun run test:cov         # Vitest coverage
```

## Frontend test setup

- Config: `vitest.config.mts` (jsdom, `@` alias, coverage include/exclude).
- Setup: `vitest.setup.ts` (jest-dom matchers, RTL cleanup).
- Test files: colocated `src/**/*.test.ts` and `src/**/*.test.tsx`.
- Mock boundaries: Better Auth client (`@/lib/auth/auth-client`), Next.js
  navigation/headers (`next/navigation`, `next/headers`), and global `fetch`.
  Do not mock the behavior under test.
- Use accessible queries (`getByRole`, `getByLabelText`) and `userEvent`.
- No Jest, Cypress, or Playwright.

## Coverage mapping

| Original browser E2E coverage                                                                                                                                                               | Vitest replacement                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Auth validation schemas                                                                                                                                                                     | `src/lib/validation/auth.test.ts`                                            |
| Error mapping and safe messages                                                                                                                                                             | `src/lib/auth/errors.test.ts`, form/container tests                          |
| Password input visibility/accessibility                                                                                                                                                     | `src/components/auth/PasswordInput.test.tsx`                                 |
| Password requirement indicators                                                                                                                                                             | `src/components/auth/PasswordRequirements.test.tsx`, `RegisterForm.test.tsx` |
| Login/register form validation, loading, errors                                                                                                                                             | `LoginForm.test.tsx`, `RegisterForm.test.tsx`                                |
| Better Auth client calls, session retrieval, fixed navigation                                                                                                                               | `LoginFormContainer.test.tsx`, `RegisterFormContainer.test.tsx`              |
| Logout and session status                                                                                                                                                                   | `LogoutButton.test.tsx`, `SessionStatus.test.tsx`                            |
| Server-side session/admin verification                                                                                                                                                      | `src/lib/auth/server.test.ts`                                                |
| Registration, duplicate email, login, invalid credentials, session persistence, logout invalidation, 401/403/admin, privilege escalation, untrusted origin, rate limiting, health/readiness | Backend `test/auth.int-spec.ts` (Vitest + Supertest)                         |

## Manual browser verification checklist

Run the frontend (`bun dev`) and backend (`bun run dev`) against the local
PostgreSQL database and verify:

1. Register a new customer; confirm redirect to `/account`, customer role, and
   session persistence after full page refresh.
2. Duplicate email registration shows the duplicate-account message.
3. Login with invalid credentials shows a generic error; valid login works;
   session survives refresh.
4. Logout redirects to `/login`; revisiting `/account` redirects to login and the
   old session is invalidated.
5. Unauthenticated `/account` and `/admin` redirect to `/login`.
6. Customer sees access denied on `/admin`; admin (provisioned with
   `bun run auth:provision-admin`) sees the verified admin page.
7. Browser DevTools confirm the session cookie is `HttpOnly`, `SameSite=Lax`,
   `Path=/` (and `Secure` in production), and that credentials are not stored in
   `localStorage`/`sessionStorage`.
8. Check mobile (375–390px), tablet (768px), and desktop (1280px+) layouts,
   light/dark themes, keyboard tab order, visible focus rings, and password
   toggle controls.
9. Confirm error/rate-limit messages are user-friendly and never expose stack
   traces, passwords, tokens, or internal error details.

## Browser-specific coverage not replaced by Vitest

The following require real browser/Next.js runtime behavior and remain manual:

- Cross-port cookie behavior between `localhost:3000` and `localhost:4000`,
  credentialed CORS, and browser `Origin` headers.
- Server-side rendering/streaming redirects and hydration behavior.
- Real cookie jar persistence across refresh and session invalidation checks.
- Visual responsive layout, dark/light themes, computed contrast, and focus
  appearance.
- Full end-to-end rate-limit timing behavior (backend API behavior and frontend
  error mapping are tested automatically).
