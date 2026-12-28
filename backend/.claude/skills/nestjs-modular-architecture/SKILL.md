---
name: nestjs-modular-architecture
description: NestJS modular architecture conventions for FreshCart AI backend. Use when creating or refactoring modules, controllers, services, providers, DTOs, guards, interceptors, filters, configuration, or organizing the NestJS application.
---

# NestJS Modular Architecture

FreshCart AI's backend is a NestJS + TypeScript API organized by business domain, not by technical layer.

## Module structure

- One feature module per domain: `auth`, `users`, `products`, `inventory`, `categories`, `cart`, `orders`, `payments`, `assistant` (AI), `health`.
- Each module lives in `src/modules/<domain>/`:
  - `<domain>.module.ts` — wiring and exports
  - `<domain>.controller.ts` — HTTP boundary
  - `<domain>.service.ts` — business logic
  - `dto/` — request/response DTOs with validation
  - `entities/` or `schemas/` — Drizzle table definitions owned by this module or shared `src/db/schema/`
  - `<domain>.repository.ts` — optional data-access wrapper when queries are complex
  - `*.spec.ts` — unit tests colocated; integration tests in `test/`
- Shared infrastructure lives in `src/common/` (filters, interceptors, decorators, guards, pipes, types) and `src/config/`.
- Database setup lives in `src/db/` (schema, connection provider, migrations folder).

## Boundaries and dependency rules

- Controllers are thin: parse/validate input, call one service method, map the result. No business logic, no ORM calls.
- Services own business rules and transactions. They must not depend on HTTP request/response objects; pass explicit arguments.
- Access another module only through its exported provider. Do not import another module's repository, table queries, or internal files.
- Avoid circular dependencies. If two modules need each other, extract shared logic into a third module or define an event/contract.
- Export only what other modules need from `<domain>.module.ts`; keep everything else internal.
- Cross-module integration requires an agreed API contract first (see `rest-api-design`).

## Dependency injection and configuration

- Use constructor injection with `private readonly`. Prefer injecting tokens/interfaces for providers that cross boundaries (e.g. `AI_PROVIDER`).
- Register global concerns once: `ValidationPipe` (global, `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`), exception filter, logging interceptor, response mapping where needed.
- Use `ConfigModule.forRoot({ isGlobal: true, validationSchema })` and validate required env vars at boot. Access config only via `ConfigService`; never read `process.env` in feature code.
- Use `@nestjs/throttler` for rate limiting and `@nestjs/terminus` for health checks.
- Use lifecycle hooks (`OnModuleInit`/`OnModuleDestroy`) to manage external clients (DB pool, AI client).

## Request pipeline conventions

- Validation: DTOs annotated with `class-validator`/`class-transformer` (or Zod pipes if the project adopts them). Never trust body, query, or params without validation.
- Errors: throw Nest HTTP exceptions (`BadRequestException`, `NotFoundException`, `ConflictException`, `ForbiddenException`, `UnauthorizedException`) or domain-specific subclasses. One global exception filter formats all error responses.
- Auth context: use guards and `@CurrentUser()` param decorator; never read a token manually in controllers.
- Logging: Nest `Logger` per class. Never log request bodies containing passwords/tokens or sensitive PII. Include request id/correlation id.
- Interceptors: cross-cutting concerns only (serialization, logging, timing). Keep business logic out.

## Database access rules

- The database provider lives in a dedicated `DatabaseModule` exporting the Drizzle instance. Feature services query through Drizzle or a repository.
- Multi-step writes that must be atomic run inside `db.transaction(...)`.
- Schema changes are made only through Drizzle migrations; never mutate tables manually.

## Async and AI boundaries

- Long-running work (AI completions, order notifications) that can exceed a request budget should be queued or streamed; do not block request handlers unnecessarily.
- External providers (OpenRouter, payment, email) are accessed behind injectable service interfaces so they can be mocked in tests.

## Examples of good vs bad

- Good: `OrdersService` depends on `ProductsService` (exported) to check stock; `OrdersController` only validates and delegates.
- Bad: importing `products` table directly into `orders.service.ts` and duplicating stock rules, or calling `fetch()` to the AI provider inside a controller.
