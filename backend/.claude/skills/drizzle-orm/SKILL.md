---
name: drizzle-orm
description: Drizzle ORM conventions for FreshCart AI backend. Use when defining or editing database schemas, writing typed queries, creating relations, generating or running migrations, configuring drizzle.config.ts, or wrapping transactions.
---

# Drizzle ORM

Drizzle is the typed query builder and migration tool for FreshCart AI's PostgreSQL database.

## Project layout

- Schema files: `src/db/schema/<domain>.ts` (e.g. `users.ts`, `products.ts`, `orders.ts`), re-exported from `src/db/schema/index.ts`.
- Database provider: `src/db/database.module.ts` / `database.provider.ts` creating the Drizzle client from the connection string in `ConfigService`.
- Migrations: `drizzle/` (generated SQL + `meta/`), configured in `drizzle.config.ts`.
- Use `drizzle-kit` via the project's Bun scripts (e.g. `bun run db:generate`, `bun run db:migrate`); inspect `package.json` before running commands.

## Schema conventions

- Use `pgTable`, `pgEnum`, `uuid`, `varchar`/`text`, `integer`, `numeric`, `boolean`, `timestamp({ withTimezone: true })`, `jsonb`, `index`, `uniqueIndex`, `primaryKey`, `foreignKey`.
- Table names and column names follow PostgreSQL conventions (`snake_case`), written explicitly in Drizzle: `varchar('email', { length: 255 }).notNull().unique()`.
- Use `.$type<...>()` with `jsonb` for typed JSON payloads; validate their runtime shape with Zod at the boundary.
- Define `relations()` alongside tables for the relational query API; export inferred types:

```ts
export const products = pgTable('products', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 220 }).notNull().unique(),
  price: numeric('price', { precision: 12, scale: 2 }).notNull(),
  stockQuantity: integer('stock_quantity').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
```

- Export `$inferSelect` and `$inferInsert` types from the schema; do not hand-write duplicate entity interfaces.
- Prefer explicit `timestamps` helper (createdAt/updatedAt) for consistency across tables.
- Add indexes/unique constraints in the table definition (third argument callback) so migrations capture them.
- When using enums, define `pgEnum` once in the owning schema file and reuse it.

## Query conventions

- Use the typed query builder (`db.select().from(products).where(eq(products.slug, slug))`) or `db.query.products.findFirst({ with: { ... } })`.
- Never use `sql.raw()` with user input; use `sql` template placeholders (`sql\`${column} = ${value}\``) for dynamic expressions.
- Select explicit columns in hot paths: `db.select({ id: products.id, name: products.name })`.
- Relational queries (`db.query`) are fine for reads; check generated SQL for N+1 behavior on nested relations.
- Updates/deletes must include a `where` clause. Never call `.delete()`/`.update()` without one.
- Use `returning()` when the caller needs the written row.
- Put reusable, complex queries in a repository or service method; keep controllers free of Drizzle calls.

## Transactions

- Use `await db.transaction(async (tx) => { ... })` for atomic multi-step operations; pass `tx` to every query inside.
- Do not call external I/O (AI provider, payment gateway, email) inside a transaction.
- For stock deductions, use conditional updates and check the returned rows:

```ts
const updated = await tx
  .update(products)
  .set({ stockQuantity: sql`${products.stockQuantity} - ${qty}` })
  .where(and(eq(products.id, productId), gte(products.stockQuantity, qty)))
  .returning({ id: products.id });
if (updated.length === 0) throw new ConflictException('Insufficient stock');
```

## Migrations

- Workflow: edit schema → `drizzle-kit generate` → review the generated SQL → `drizzle-kit migrate`.
- Never edit an already-applied migration file; generate a new migration.
- Commit generated migrations and metadata to Git.
- `drizzle-kit push` is for local prototyping only; do not use it against shared or production databases.
- Validate env for `drizzle.config.ts` (`DATABASE_URL` from env, never committed).

## Validation and testing

- Use `drizzle-zod` (or manual Zod schemas) to derive request validation from schema types where appropriate, but keep API DTOs explicit.
- Unit-test query logic with a test database or mocked repository; integration tests run against a disposable PostgreSQL database and apply migrations before tests.
