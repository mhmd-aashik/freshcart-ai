---
name: backend-coding-standards
description: FreshCart AI backend coding standards. Use when writing or reviewing TypeScript/NestJS code in the backend, organizing files, naming modules and DTOs, handling errors and logging, or checking formatting and quality gates.
---

# Backend Coding Standards

These standards apply to all code in `backend/`. They complement the user's global coding standards and the stack-specific skills.

## TypeScript

- Enable `strict: true` (including `noUncheckedIndexedAccess` if the project sets it). Never use `any`; use `unknown` plus narrowing, generics, or explicit types.
- Export explicit return types on public service/controller/repository methods.
- Use `import type` for type-only imports.
- Prefer `readonly` properties and `as const` where they prevent mutation mistakes.
- Use discriminated unions for result/state types instead of optional-everything objects.
- Avoid `as` casts and non-null `!` assertions; if unavoidable, narrow with a runtime check or comment why.

## Naming conventions

| Kind | Convention | Example |
| --- | --- | --- |
| Files | kebab-case with role suffix | `products.service.ts`, `create-product.dto.ts` |
| Classes | PascalCase with role suffix | `ProductsService`, `ProductsController`, `CreateProductDto` |
| Modules | PascalCase + `Module` | `ProductsModule` |
| Guards / interceptors / filters / pipes | PascalCase + role | `RolesGuard`, `HttpExceptionFilter` |
| Interfaces / types | PascalCase, no `I` prefix | `AiProvider`, `OrderSummary` |
| Functions / variables | camelCase | `findBySlug`, `orderTotal` |
| Constants | UPPER_SNAKE_CASE | `MAX_CART_ITEMS`, `ORDER_STATUS` |
| Database tables/columns | snake_case | `order_items`, `created_at` |
| Env vars | UPPER_SNAKE_CASE | `DATABASE_URL`, `OPENROUTER_API_KEY` |
| Test files | matching subject | `products.service.spec.ts`, `orders.int-spec.ts` |

- Use suffixes consistently: `*.dto.ts`, `*.service.ts`, `*.controller.ts`, `*.module.ts`, `*.repository.ts`, `*.guard.ts`, `*.filter.ts`, `*.interceptor.ts`, `*.spec.ts`.

## Module boundaries and architecture

- Follow `nestjs-modular-architecture`: controllers thin, services hold business logic, DTOs validate at the boundary, repository/data access isolated.
- Never import another module's internal files; use its exported providers or a shared module.
- Shared code goes in `src/common/` or `src/lib/` only when used by two or more modules; keep feature-specific logic inside its module.
- Cross-module calls happen through services with typed inputs/outputs; define contracts before integrating.
- Feature flags / future modules are not implemented ahead of approval.

## Imports and formatting

- Group imports: Node built-ins → external packages → internal aliases (`@/...` or `src/...`) → relative → type-only imports; no interleaving with statements.
- Follow the project's Prettier and ESLint configuration when it exists; do not change formatter config without asking.
- Remove unused imports and variables. No `console.log`; use Nest `Logger`.

## Error handling and logging

- Throw Nest HTTP exceptions from services/controllers for client-facing errors; use domain-specific exception classes when the same error repeats.
- Do not swallow errors with empty `catch`; log unexpected errors and let the global filter format the response.
- Never expose stack traces, SQL errors, secrets, or internal identifiers in API responses.
- Log with contextual fields (requestId, userId, action) and never log passwords, tokens, or sensitive PII.
- Validate all input at the boundary; services assume validated input and still enforce business invariants.

## Configuration and security

- All configuration through `ConfigService`; no direct `process.env` in feature code.
- No hardcoded credentials, API keys, or secrets anywhere — including tests and fixtures.
- Internal/external calls use timeouts; never call external services inside database transactions.
- Follow `owasp-security` and `auth-and-authorization` for every endpoint.

## Database and DTO rules

- Database access only via Drizzle (see `drizzle-orm`), inside services/repositories; never from controllers.
- Response DTOs/shapes are explicit — do not return raw ORM entities that include sensitive columns.
- Transactions for multi-step writes; conditional updates for stock/inventory.

## Definition of done

- Typecheck passes (`bun run typecheck` or equivalent), lint/format checks pass on touched files.
- Unit tests for new logic and integration tests for new endpoints pass; report any tests not run.
- Validation, auth/roles, error paths, and database constraints covered.
- API contract documented/updated; cross-module contracts agreed before integration.
- No secrets committed; `.env.example` updated if new config vars are introduced.
- Files created/modified reported, and work stops for approval before the next phase.
