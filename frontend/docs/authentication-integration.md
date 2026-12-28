# Authentication Integration

FreshCart AI uses the official Better Auth React client (`better-auth@1.7.32`,
matching the backend) with HTTP-only session cookies issued by the NestJS API.

## Environment

```env
# Public backend origin (no trailing slash or path)
NEXT_PUBLIC_API_URL=http://localhost:4000
```

- Auth base path: `/api/v1/auth` (matches the backend `API_PREFIX=api/v1`).
- Better Auth client requests target:
  `http://localhost:4000/api/v1/auth/{sign-in/email,sign-up/email,get-session,sign-out}`.
- The backend remains the source of truth; no backend secrets (`BETTER_AUTH_SECRET`,
  `DATABASE_URL`, etc.) are exposed to the frontend.

## Structure

- `src/lib/auth/auth-client.ts` — centralized Better Auth client with
  `credentials: "include"` and typed `role` additional field.
- `src/lib/auth/errors.ts` — maps status codes/network errors to safe messages.
- `src/lib/auth/server.ts` — server-only session and admin verification against
  the backend with forwarded cookies.
- `src/components/auth/*FormContainer.tsx` — client integration for the existing
  presentation forms; they submit only `{ name, email, password }` (registration)
  or `{ email, password }` (login).
- `src/app/account/page.tsx` — server-verified authenticated route.
- `src/app/admin/page.tsx` — server-verified administrator route using the
  backend admin guard.
- Client logout and session status use `authClient.signOut()` and
  `authClient.useSession()`.

No auth tokens or credentials are stored in `localStorage` or `sessionStorage`;
the theme preference remains the only local storage key.

## Cookie behavior in development

Cookies are scoped by host, not port. The backend sets a host-only cookie for
`localhost` with `Path=/`, `HttpOnly`, and `SameSite=Lax` (no `Secure` in
development). The browser therefore sends it to both `http://localhost:4000` and
`http://localhost:3000`.

- Browser requests from `:3000` to `:4000` are cross-origin but same-site;
  `SameSite=Lax` permits cookies and `credentials: "include"` is required.
- The browser sends `Origin: http://localhost:3000`, which matches the backend
  CORS allowlist and Better Auth trusted origins.
- Next.js Server Components read the cookie from the incoming request and
  forward it as a `Cookie` header to the backend for server-side verification.
  These server verification calls use `cache: "no-store"` and
  `disableRefresh=true` so they are read-only and never cached.

## Production deployment assumptions

- `BETTER_AUTH_URL` must be HTTPS; production cookies use the `__Secure-` prefix
  and `Secure`, with `SameSite=Lax`.
- The frontend origin must be listed in backend `FRONTEND_URL`; the API origin
  must be the configured `NEXT_PUBLIC_API_URL`.
- Protected page server-side verification requires the Next.js server to receive
  the session cookie. With a separate API host, choose one of:
  1. **Same-origin reverse proxy (recommended):** serve `/api` from the frontend
     origin and proxy to the backend so cookies stay first-party.
  2. **Cross-subdomain cookie:** configure the backend cookie domain (for
     example `.example.com`) so sibling subdomains share the session cookie.
- Deployments where the frontend and API are unrelated sites cannot rely on
  third-party cookies; use the same-origin proxy. No proxy or cookie-domain
  architecture change was introduced in Phase 07C.

## Security notes

- Login errors use a generic “Invalid email or password.” message to avoid
  account enumeration; duplicate registration shows the backend’s duplicate
  account message.
- Post-login and post-registration navigation always targets the fixed internal
  `/account` path; query-string redirects are ignored.
- Admin access is verified by both the Next.js Server Component and the backend
  `GET /api/v1/admin/access-check` guard.
- CSRF/origin checks, rate limiting, session expiry, and logout revocation stay
  enforced by the backend.

## Testing

Automated tests use Vitest only:

```bash
# frontend unit/component tests (React Testing Library + jsdom)
cd frontend && bun run test
cd frontend && bun run test:cov

# backend API integration tests (Vitest + Supertest + PostgreSQL)
cd backend && bun run test:integration
```

Frontend coverage includes validation schemas, safe error mapping, auth form
behavior, Better Auth container calls, logout/session status, and server-side
session/admin helpers. Backend integration tests cover registration, duplicate
email, login, invalid credentials, session retrieval/expiry, logout
invalidation, protected endpoints, roles, privilege escalation attempts,
untrusted origins, rate limiting, and health/readiness.

Complete browser journeys and browser-specific behavior (real HTTP-only cookies
across ports, credentialed CORS, SSR redirects/hydration, responsive layouts,
dark/light themes, keyboard/focus appearance) are verified manually using the
checklist in `docs/testing.md`. The backend rate limit is 10 sign-in attempts per
minute per client IP.
