import { resolve } from "node:path";

import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

const SAFE_DATABASE_NAME = /^[a-zA-Z0-9_]+$/;

export default async function setupTestDatabase(): Promise<void> {
  const testDatabaseUrl = process.env["VITEST_TEST_DATABASE_URL"];
  if (!testDatabaseUrl) {
    throw new Error(
      "VITEST_TEST_DATABASE_URL is required for integration tests",
    );
  }

  const databaseUrl = new URL(testDatabaseUrl);
  const databaseName = databaseUrl.pathname.replace(/^\//, "");
  if (
    !databaseName.endsWith("_test") ||
    !SAFE_DATABASE_NAME.test(databaseName)
  ) {
    throw new Error(
      "Integration test database must be a safe *_test database name",
    );
  }

  const adminUrl = new URL(testDatabaseUrl);
  adminUrl.pathname = "/postgres";
  const adminPool = new Pool({
    connectionString: adminUrl.toString(),
    connectionTimeoutMillis: 5_000,
  });

  try {
    const existing = await adminPool.query(
      "select 1 from pg_database where datname = $1",
      [databaseName],
    );
    if (existing.rowCount === 0) {
      try {
        await adminPool.query(`create database "${databaseName}"`);
      } catch (error: unknown) {
        const code =
          typeof error === "object" && error !== null
            ? (error as Record<string, unknown>)["code"]
            : undefined;
        if (code !== "42P04") {
          throw error;
        }
      }
    }
  } finally {
    await adminPool.end();
  }

  const pool = new Pool({
    connectionString: testDatabaseUrl,
    connectionTimeoutMillis: 5_000,
  });
  try {
    const db = drizzle(pool);
    await migrate(db, {
      migrationsFolder: resolve(process.cwd(), "drizzle"),
    });
    await pool.query(
      "TRUNCATE TABLE categories, sessions, accounts, verifications, users RESTART IDENTITY CASCADE",
    );
  } finally {
    await pool.end();
  }
}
