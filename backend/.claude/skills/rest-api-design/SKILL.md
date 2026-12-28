---
name: rest-api-design
description: REST API design conventions for FreshCart AI backend. Use when defining endpoints, request/response contracts, status codes, error formats, pagination, versioning, validation, or OpenAPI documentation.
---

# REST API Design

The FreshCart AI backend exposes a versioned JSON REST API consumed by the Next.js frontend and, later, other clients.

## Contracts first

- Define the API contract (method, path, request schema, response schema, status codes, auth requirements, error cases) before implementing a feature or cross-module integration.
- Document contracts in `backend/docs/api/` or directly with OpenAPI decorators (`@nestjs/swagger`). Keep them in sync with implementation.
- Coordinate contract changes with the `frontend-engineer`; breaking changes require a new version or explicit approval.
- DTOs are the source of truth for request validation (`class-validator` or Zod). Define response DTOs/shapes explicitly; do not leak raw database rows (e.g. never return `passwordHash`).

## URL and method conventions

- Base path: `/api/v1`. Versioning is URI-based (`/api/v1/products`).
- Resources are plural nouns: `/products`, `/orders`, `/users`, `/cart/items`.
- Use nested resources only for true ownership with short depth: `/orders/:orderId/items`.
- HTTP verbs carry the action: `GET` (read, safe/idempotent), `POST` (create/action), `PATCH` (partial update), `PUT` (full replace), `DELETE` (remove).
- No verbs in URLs (`/products/search` is an exception only for complex queries; prefer `GET /products?search=...`).
- Resource identifiers are opaque (UUID) strings; validate format in path params.
- Actions that don't map to CRUD use a sub-resource/action endpoint, e.g. `POST /orders/:id/cancel`, `POST /cart/items`.

## Status codes

| Situation | Code |
| --- | --- |
| Successful read/update | `200 OK` |
| Resource created | `201 Created` |
| Accepted async work (e.g. AI job) | `202 Accepted` |
| Deleted with no body | `204 No Content` |
| Validation failure | `400 Bad Request` (or `422 Unprocessable Entity`) |
| Missing/invalid auth | `401 Unauthorized` |
| Authenticated but not allowed | `403 Forbidden` |
| Resource not found | `404 Not Found` |
| Conflict (duplicate email, stock race) | `409 Conflict` |
| Rate limited | `429 Too Many Requests` |
| Unexpected server error | `500 Internal Server Error` |

Use codes consistently; the frontend depends on them.

## Response and error envelope

- Return consistent JSON shapes. Error responses share one format produced by a global filter:

```json
{
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Only 2 units of Organic Apples are available.",
    "details": [{ "field": "quantity", "message": "Must be <= 2" }],
    "requestId": "..."
  }
}
```

- `message` is safe to display; `details` holds field validation errors; never include stack traces or SQL errors.
- Dates are ISO 8601 UTC strings; money is a decimal string or minor units consistently defined in the contract (e.g. `{ "amount": "4.99", "currency": "USD" }`).
- Lists return a wrapper object with pagination metadata rather than a bare array when pagination applies:

```json
{ "items": [], "nextCursor": "...", "total": 120 }
```

## Pagination, filtering, and sorting

- Prefer cursor-based pagination for large or rapidly changing datasets (`?limit=20&cursor=...`); use bounded `limit` (default 20, max 100) and `page` only for admin tables where needed.
- Filtering uses explicit, validated query params (`?category=produce&search=apple&inStock=true`).
- Sorting uses an allowlisted `sort` param (e.g. `?sort=price:asc`), never raw SQL ordering.
- Validate unknown query params (reject or ignore deliberately) to avoid surprises.

## Auth, validation, and idempotency

- Public endpoints are explicitly marked; everything else requires authentication. Role checks are enforced server-side per endpoint.
- Validate all inputs at the boundary; reject unknown fields (`whitelist`/`forbidNonWhitelisted`).
- Mutating endpoints that can be retried by clients (orders, payments) accept an `Idempotency-Key` header or equivalent and return the original result for repeats.
- Set proper CORS allowlist for the frontend origin and rate limits on auth and AI endpoints.

## Documentation and evolution

- Maintain OpenAPI/Swagger docs at a dev-only route with auth schemes and example payloads.
- Additive changes (new optional field) are non-breaking; removing/renaming fields or changing types requires a version bump and frontend coordination.
- Health endpoint: `GET /api/v1/health`.
