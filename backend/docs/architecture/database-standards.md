# Database Engineering Standards

Conventions for PostgreSQL and Drizzle ORM across FreshCart AI backend modules.
These apply to every business schema introduced in an approved module phase.

## Schema conventions

- **Primary keys:** UUID (`uuid` defaulting to `gen_random_uuid()`) for
  external-facing entities; avoid sequential IDs where enumeration is a risk.
- **Naming:** `snake_case` plural table names and `snake_case` columns in the
  database; `camelCase` TypeScript property names in Drizzle definitions
  (written explicitly, e.g. `stockQuantity: integer("stock_quantity")`).
- **Timestamps:** `timestamp(..., { withTimezone: true })` (`timestamptz`)
  stored in UTC; include `created_at` / `updated_at` with `now()` defaults.
- **Constraints:** explicit `NOT NULL`, `UNIQUE`, `CHECK`, and foreign keys with
  deliberate `ON DELETE` behavior (`RESTRICT`, `CASCADE`, or `SET NULL`).
- **Indexes:** index every foreign key and frequently filtered/sorted columns;
  add partial or GIN indexes only where query patterns justify them. Avoid
  speculative indexes and duplicate indexes already created by unique
  constraints.
- **Money:** store integer minor units or exact `numeric(12, 2)` values with a
  currency code; never floating-point types.
- **State machines:** PostgreSQL enums or constrained text with `CHECK`
  constraints for stable statuses.
- **Sensitive data:** store only password hashes; never plaintext passwords,
  tokens, or payment card data.

## Transactions and concurrency

- Wrap multi-step writes in `db.transaction(...)` and keep transactions short.
- Use atomic conditional updates or row locks (`SELECT ... FOR UPDATE`) for
  inventory/stock and order placement; check affected row counts.
- Use unique constraints or idempotency keys for retry-safe operations.
- Never call external services (AI provider, payments, email) inside a
  transaction.

## Migrations

- All schema changes go through version-controlled Drizzle Kit migrations
  (`bun run db:generate` → review SQL → `bun run db:migrate`).
- Commit generated migrations and metadata; never edit applied migrations.
- Destructive migrations (dropping/altering columns or tables with data) require
  explicit approval and a rollback/backup plan.
- `drizzle-kit push` is not the default workflow and must not target shared or
  production databases.
- Business schemas are introduced only during their approved module phases; an
  empty schema is expected until then.
- Run migrations as a deliberate deploy step, not during application boot or
  container builds.

## Connections and operations

- Use one shared `pg` `Pool` and a single Drizzle instance injected through the
  `DATABASE` token from `DatabaseModule`; never create connections per request.
- Database configuration comes from validated `ConfigService` values
  (`DATABASE_URL`, `DATABASE_POOL_MIN`, `DATABASE_POOL_MAX`). Never log
  connection strings or credentials.
- Readiness (`GET /api/v1/health/ready`) runs a lightweight `SELECT 1`;
  failures return `503` without exposing internal errors.
- The application closes the pool gracefully through the module lifecycle
  (`onModuleDestroy`) and `enableShutdownHooks()`.
- Integration tests use an isolated database; never point tests at shared or
  production data.
