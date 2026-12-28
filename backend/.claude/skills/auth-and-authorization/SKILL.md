---
name: auth-and-authorization
description: Authentication and authorization conventions for FreshCart AI backend. Use when implementing login, registration, sessions, JWT or cookie auth, password handling, RBAC guards, role checks, or protecting endpoints.
---

# Authentication and Authorization

FreshCart AI has customer accounts and privileged staff roles (admin, inventory/order staff). Auth is implemented only when the relevant phase is approved.

## Authentication approach

- Use short-lived access tokens (JWT, e.g. 15 minutes) plus rotating refresh tokens (e.g. 7–30 days), or opaque server-side sessions. Choose one approach and document it before coding.
- For browser clients, prefer `HttpOnly`, `Secure`, `SameSite=Lax/Strict` cookies over storing tokens in `localStorage`.
- JWT signing secret and refresh-token secret come from environment config (`ConfigService`); validate they are present at boot. Never hardcode, log, or return secrets.
- Access tokens include minimal claims (`sub`, `role`, `iat`, `exp`, `jti`); never include PII or sensitive data.
- Refresh token rotation: invalidate the old token on use; revoke all sessions on password change or suspicious reuse. Store refresh token hashes server-side if persisted.
- Logout clears cookies/revokes refresh tokens.
- Support token expiry cleanly: `401` for expired/invalid tokens, distinct handling on the client to refresh or redirect.

## Registration and passwords

- Validate email format and normalize (lowercase/trim); enforce password policy (minimum length 12, check against common passwords if available).
- Hash passwords with argon2id (or bcrypt with adequate cost). Never store, log, or return plaintext passwords. Never include `passwordHash` in any API response.
- Registration and login endpoints are rate-limited (`@nestjs/throttler`) and return generic errors on failed login (no user-enumeration hints).
- Email verification and password reset: generate single-use, time-limited random tokens, store only their hashes, and invalidate after use.
- Do not disclose whether an email exists on forgot-password; always return a generic acknowledgment.

## Authorization (RBAC and ownership)

- Roles: start with a small set (`customer`, `staff`, `admin` or as approved). Define permissions per role in one place and document them.
- Enforce authorization server-side in guards and services on every protected endpoint — never rely on the UI hiding a button.
- Use Nest guards with metadata decorators:

```ts
@Roles('admin')
@Get('admin/users')
listUsers() { ... }
```

- `@Public()` explicitly marks unauthenticated endpoints; default-deny when a global auth guard is registered.
- Ownership checks: customers may only access their own cart, orders, addresses (`order.userId === currentUser.id`). Return `404` (not `403`) for resources that shouldn't be revealed to exist when appropriate; use `403` when access is forbidden but existence is known.
- Staff/admin endpoints check role plus any required scope; do not trust role or userId from the request body — read the authenticated user from the verified token/session.

## Session and request context

- Provide a `@CurrentUser()` decorator returning a typed user context from the verified token.
- Keep auth logic in an `AuthModule` with `AuthService`, `AuthController`, `JwtStrategy`/guard, and exported guards. Other modules import the auth guard/decorators rather than re-implementing token parsing.
- Never accept tokens via URL query parameters. Do not pass tokens through logs or analytics.

## Authorization for AI and external calls

- The AI assistant calls backend tools/services with the authenticated user's scope; never let the model choose the userId or bypass ownership checks. Tool handlers re-verify authorization using the server-side user context.
- Server-to-server secrets (OpenRouter, payment) stay on the server and are never embedded in prompts, responses, or client bundles.

## Verification checklist

- Public endpoints are explicitly marked; everything else rejects missing/invalid/expired credentials with `401`.
- Role and ownership tests exist for every protected endpoint (unit + integration).
- Cookies have `HttpOnly`, `Secure` (in production), appropriate `SameSite`, and scoped `Path`.
- No secrets or password material in code, logs, error responses, or test snapshots.
- Auth endpoints are rate-limited and covered by tests for lockout/throttle behavior where implemented.
