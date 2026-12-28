---
name: owasp-security
description: OWASP security practices for FreshCart AI backend. Use when implementing input validation, access control, secrets handling, headers, CORS, rate limiting, file uploads, logging, dependency safety, or reviewing code for security issues.
---

# OWASP Security Practices

Apply the OWASP Top 10 baseline to all FreshCart AI backend code and reviews.

## 1. Broken access control

- Enforce authentication and authorization server-side on every endpoint (see `auth-and-authorization`).
- Verify object ownership on every read/write (`userId` from the verified session, never from request bodies or query params).
- Default-deny: protect endpoints globally and explicitly mark public ones.
- Do not expose sequential IDs where enumeration is a risk; use UUIDs.
- Never rely on frontend route guards or hidden UI for security.

## 2. Cryptographic failures

- TLS only in deployed environments; never send credentials over plain HTTP.
- Passwords hashed with argon2id/bcrypt; secrets from environment config; compare tokens with constant-time comparison where applicable.
- Do not store sensitive data (card numbers, raw tokens, passwords) in plaintext or in logs.
- Prefer platform-managed secrets in production; never commit `.env` files (already gitignored).

## 3. Injection

- All SQL goes through Drizzle parameterized queries; never concatenate user input into SQL (`sql.raw` with input is forbidden).
- Validate and sanitize all input with DTO + `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`).
- Prevent XSS at the boundary: API returns JSON; frontend must not render untrusted HTML. Strip/escape user-generated text where rendered.
- Be careful with NoSQL/command/template injection if any dynamic execution or shell commands are introduced (prefer avoiding shell calls altogether; if unavoidable use argument arrays, never string interpolation).
- AI prompts are an injection surface: treat user content and retrieved data as untrusted input; see `openrouter-llm`.

## 4. Insecure design and components

- Keep dependencies minimal and up to date. Use `bun audit` / lockfile review; do not add unmaintained packages.
- Pin container base images and dependency versions; review advisories before upgrading major versions.
- Do not disable security features (CORS wildcard with credentials, disabled guards, `rejectUnauthorized: false`) without explicit approval.

## 5. Security misconfiguration

- Use `helmet` for security headers; configure CORS with an explicit allowlist of frontend origins from config.
- Disable Swagger/OpenAPI docs and verbose error details in production; never return stack traces to clients.
- Validate all required env vars at startup (fail fast); do not ship default secrets.
- Set body size limits; disable unused HTTP methods; configure secure cookie flags.
- Serve the API only through expected routes; health endpoint reveals no internals.

## 6. Identification and authentication failures

- Rate-limit authentication, password reset, and AI endpoints (`@nestjs/throttler`).
- Enforce password policy, session revocation, refresh token rotation, and generic login errors.
- Implement account lockout/backoff or throttling for repeated failed logins.

## 7. Software and data integrity failures

- Do not deserialize untrusted data with eval/Function; validate JSON payloads with schema.
- Uploads (if any): validate type and size, store outside the web root/object storage, randomize filenames, never trust `Content-Type` alone.
- Lock down CI/CD and dependency installation; use frozen lockfiles in CI.

## 8. Logging and monitoring failures

- Log security-relevant events (login failures, permission denials, admin actions, AI tool calls) with request id, without secrets, passwords, tokens, or full PII.
- Never log full request bodies for auth or AI endpoints; redact sensitive fields.
- Ensure logs are accessible to operators; alerting is added when infrastructure is configured.

## 9. SSRF and server-side requests

- Never fetch arbitrary user-supplied URLs from the server without allowlisting.
- Calls to OpenRouter and other providers use fixed base URLs from config; user input goes into prompt content, not request destinations.
- Validate redirects and disallow unexpected protocols/hosts if any URL fetching is added (e.g. product image import).

## 10. API abuse and resource exhaustion

- Enforce request size limits, pagination bounds, and timeouts on external calls.
- Rate-limit expensive endpoints (AI assistant, search) per user/IP.
- Bound LLM prompt size, max tokens, and retries to prevent cost abuse.

## Security review checklist

- Every new endpoint: auth, role/ownership checks, input validation, rate limit considered.
- No secrets, tokens, or PII in code, logs, errors, or tests.
- Errors return a safe envelope with a request id, never internals.
- Dependencies added are justified and audited.
- Security-relevant behavior covered by tests.
