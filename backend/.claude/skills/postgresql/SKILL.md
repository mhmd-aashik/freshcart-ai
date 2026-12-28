---
name: postgresql
description: PostgreSQL conventions for FreshCart AI backend. Use when designing tables, writing SQL or queries, indexing, managing migrations, transactions, or reviewing database performance and data integrity.
---

# PostgreSQL

PostgreSQL is FreshCart AI's system of record. Schema changes go through Drizzle migrations (see the `drizzle-orm` skill).

## Schema design conventions

- Table and column names: `snake_case`, plural table names (e.g. `products`, `order_items`, `users`).
- Primary keys: `uuid` default `gen_random_uuid()` (or generated in app) for external-facing entities; never expose sequential ids if avoidable.
- Timestamps: `timestamptz` with `created_at` and `updated_at` defaults (`now()`), updated on change. Store UTC; convert in the application/UI.
- Money: `numeric(12,2)` (or integer minor units if the project chooses); never `float`/`double precision` for currency. Store currency code.
- Enums: prefer PostgreSQL enums or constrained text with `CHECK` constraints for stable state machines (`order_status`, `payment_status`, `user_role`).
- Foreign keys: always define `REFERENCES` with an explicit `ON DELETE` behavior (`RESTRICT`, `CASCADE`, or `SET NULL`) chosen deliberately.
- Required fields use `NOT NULL`. Add `UNIQUE` constraints where the business rule requires uniqueness (e.g. `users.email`, `products.slug`, `(order_id, product_id)` where appropriate).
- Sensitive data: never store plaintext passwords, tokens, or card data. Store password hashes only (argon2id/bcrypt). Do not store raw payment card numbers.
- Inventory: quantities stored as integers with `CHECK (stock_quantity >= 0)` or equivalent; decrements must be atomic (see concurrency below).

## Indexing

- Every foreign key column gets an index.
- Index columns used in frequent `WHERE`, `ORDER BY`, and join conditions (e.g. `products.category_id`, `products.slug`, `orders.user_id`, `orders.status`, `orders.created_at`).
- Use partial indexes for common filtered subsets (e.g. active products).
- Use GIN indexes for full-text search (`to_tsvector`) or JSONB containment.
- Do not add speculative indexes; verify with `EXPLAIN ANALYZE` on realistic data.
- Unique constraints already create indexes; don't duplicate them.

## Transactions and concurrency

- Wrap multi-step writes in a transaction (`BEGIN`/`COMMIT` via `db.transaction`).
- Inventory and order placement must be concurrency-safe: use `SELECT ... FOR UPDATE` or atomic conditional updates (`UPDATE inventory SET quantity = quantity - $1 WHERE product_id = $2 AND quantity >= $1`), and check affected row count.
- Keep transactions short; do not call external services (AI, payments, email) inside an open transaction.
- Use idempotency keys/unique constraints to prevent duplicate orders on retries.

## Query rules

- Always parameterize queries (`$1`, `$2` or Drizzle's `sql` placeholders). Never interpolate user input into SQL strings.
- Select only needed columns for large tables; avoid `SELECT *` in production code paths.
- Avoid N+1 queries: use joins or batched `WHERE id IN (...)` / Drizzle relational queries.
- Paginate lists with keyset/cursor pagination on large tables (`ORDER BY created_at, id` with a cursor) or bounded `LIMIT`/`OFFSET`.
- Use `RETURNING` for inserts/updates where the caller needs the row.
- Use `EXPLAIN ANALYZE` to validate slow queries; check for sequential scans on large tables and missing indexes.

## Migrations and operations

- Migrations are generated and versioned (Drizzle Kit) and committed to Git.
- Never edit an applied migration; create a new one.
- Use `drizzle-kit generate` + `migrate` for real environments; `drizzle-kit push` only for local prototyping with approval.
- Run migrations as a deliberate deploy step; back up/consider locks before destructive changes.
- Use a connection pool with sane limits (e.g. `postgres`/`pg` pool); reuse one client across requests.
- Health check verifies the database connection (`SELECT 1`).
- In tests, use an isolated database (per-test transaction rollback or truncate) and never point tests at a shared or production database.
