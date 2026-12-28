# Authentication API

FreshCart AI uses Better Auth for email/password authentication, backed by
PostgreSQL and Drizzle ORM. Sessions are database-backed and delivered to
browsers through HTTP-only cookies. No JWT access tokens are issued and clients
must not store session tokens in `localStorage`.

## Base path

All Better Auth endpoints are mounted at `/api/v1/auth` (derived from the
configured `API_PREFIX`).

| Method | Path                         | Auth   | Description                                                                                 |
| ------ | ---------------------------- | ------ | ------------------------------------------------------------------------------------------- |
| `POST` | `/api/v1/auth/sign-up/email` | Public | Register with `{ name, email, password }`. New accounts always receive the `customer` role. |
| `POST` | `/api/v1/auth/sign-in/email` | Public | Sign in with `{ email, password }` and receive a session cookie.                            |
| `GET`  | `/api/v1/auth/get-session`   | Cookie | Return the current user and session, or `null`.                                             |
| `POST` | `/api/v1/auth/sign-out`      | Cookie | Revoke the current session and clear the session cookie.                                    |
| `POST` | `/api/v1/auth/update-user`   | Cookie | Update safe profile fields (`name`, `image`). The `role` field is rejected with `400`.      |

Passwords must be 12–128 characters. Passwords are hashed with Better Auth's
default password hashing (scrypt) and are never returned by any endpoint.

Better Auth also mounts its other default email/password session routes (for
example `change-password`, `list-sessions`, and the revoke-session routes).
Password reset, email verification, and social sign-in are not configured in
this phase and are outside the supported contract.

## Protected application endpoints

These endpoints use the NestJS authentication guard, which resolves the
session from the request cookie and validates it against the database.

| Method | Path                         | Required role | Description                                                                                                    |
| ------ | ---------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/users/me`           | Authenticated | Return safe profile fields: `id`, `name`, `email`, `emailVerified`, `image`, `role`, `createdAt`, `updatedAt`. |
| `GET`  | `/api/v1/admin/access-check` | `admin`       | Return `{ authorized: true, userId, role: "admin" }` when the caller is an admin.                              |

Nest application endpoints use the standard error envelope:

- `401` with code `UNAUTHORIZED` when the session is missing, expired, or revoked.
- `403` with code `FORBIDDEN` when the authenticated user lacks the required role.
- `404` with code `NOT_FOUND` for unknown routes.

Health endpoints (`GET /api/v1/health`, `GET /api/v1/health/ready`) are
explicitly public.

## Better Auth response and error format

Better Auth routes return their own JSON format, not the Nest error envelope:
successful responses are plain objects and errors are `{ code, message }`.

| Status | Meaning                                                                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `400`  | Validation failure, invalid password length, or a disallowed field such as `role` on `update-user`.                              |
| `401`  | Invalid email or password.                                                                                                       |
| `403`  | Untrusted or missing `Origin` header on a state-changing request (CSRF protection).                                              |
| `411`  | Chunked auth request body without a `Content-Length` header.                                                                     |
| `413`  | Auth request body exceeds 100 KB.                                                                                                |
| `422`  | Sign-up email already exists (`USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL`). This intentionally reveals that the email is registered. |
| `429`  | Rate limit exceeded; `X-Retry-After` gives the wait time in seconds.                                                             |

Sign-up, sign-in, and `get-session` responses include Better Auth's `token`
field for non-browser clients. Browser clients must rely on the HTTP-only
cookie and must not persist that token in `localStorage`.

## Session and cookie behavior

- Session cookie: `better-auth.session_token` in development and test;
  `__Secure-better-auth.session_token` in production.
- Flags: `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` in production.
  Production requires an `https://` `BETTER_AUTH_URL`.
- Sessions expire after 7 days and are renewed daily while active. The Nest
  guard forwards any refreshed `Set-Cookie` header to the response.
- Signing out deletes the session row, so replaying an old cookie returns `401`.
- Authentication and profile changes require a trusted `Origin` header
  (configured from `FRONTEND_URL`; the backend origin from `BETTER_AUTH_URL` is
  also trusted automatically). Origin and CSRF validation stay enabled in every
  environment, including tests.
- Sign-in and sign-up are limited to 10 requests per minute per client IP and
  path; other auth routes share a 100 requests per minute limit. The client IP
  is taken from the socket peer address, not from client-supplied
  `X-Forwarded-For` headers. Rate-limit counters are in memory per API instance.
- Auth request bodies are capped at 100 KB.

Clients must send cookies with `credentials: "include"` (fetch) or
`withCredentials: true` (axios), and the CORS allowlist permits only the
configured frontend origin with credentials enabled.

## Roles

Two roles are supported: `customer` and `admin`. Public registration always
assigns `customer`. The `role` column is server-managed and ignored/rejected in
public payloads. Admin accounts are provisioned only through the local
development command:

```bash
bun run auth:provision-admin
```

The command refuses to run when `NODE_ENV=production`, accepts credentials via
`ADMIN_EMAIL`, `ADMIN_PASSWORD`, and optional `ADMIN_NAME` environment variables
or interactive prompts, and is safe to re-run for an existing admin. It refuses
to promote an existing non-admin account so a pre-registered email cannot be
taken over.
