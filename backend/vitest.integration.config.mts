import { existsSync } from "node:fs";
import { resolve } from "node:path";

import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// Integration tests run against an isolated test database. Existing process
// environment variables take precedence over backend/.env.
const envFilePath = resolve(process.cwd(), ".env");
if (existsSync(envFilePath)) {
  process.loadEnvFile(envFilePath);
}

function deriveTestDatabaseUrl(databaseUrl: string): string {
  const url = new URL(databaseUrl);
  const databaseName = url.pathname.replace(/^\//, "");
  if (!databaseName) {
    throw new Error("DATABASE_URL must include a database name");
  }
  url.pathname = `/${databaseName}_test`;
  return url.toString();
}

const applicationDatabaseUrl = process.env["DATABASE_URL"];
const configuredTestDatabaseUrl = process.env["TEST_DATABASE_URL"];
const testDatabaseUrl =
  configuredTestDatabaseUrl ??
  (applicationDatabaseUrl
    ? deriveTestDatabaseUrl(applicationDatabaseUrl)
    : undefined);

if (!testDatabaseUrl) {
  throw new Error(
    "Integration tests require TEST_DATABASE_URL or DATABASE_URL to derive an isolated *_test database",
  );
}
const testDatabaseName = new URL(testDatabaseUrl).pathname.replace(/^\//, "");
if (!testDatabaseName.endsWith("_test")) {
  throw new Error(
    "Integration test database name must end with _test to protect development data",
  );
}
if (applicationDatabaseUrl && testDatabaseUrl === applicationDatabaseUrl) {
  throw new Error(
    "Integration tests must not run against DATABASE_URL; use an isolated TEST_DATABASE_URL",
  );
}

process.env["VITEST_TEST_DATABASE_URL"] = testDatabaseUrl;

export default defineConfig({
  plugins: [
    swc.vite({
      module: { type: "es6" },
      jsc: {
        target: "es2023",
        parser: { syntax: "typescript", decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
    }),
  ],
  test: {
    environment: "node",
    include: ["test/**/*.int-spec.ts"],
    globalSetup: ["./test/global-setup.ts"],
    env: {
      NODE_ENV: "test",
      PORT: "4000",
      FRONTEND_URL: "http://localhost:3000",
      API_PREFIX: "api/v1",
      SWAGGER_ENABLED: "true",
      BETTER_AUTH_SECRET: "test-only-better-auth-secret-0123456789abcdef",
      BETTER_AUTH_URL: "http://localhost:4000",
      DATABASE_URL: testDatabaseUrl,
      DATABASE_POOL_MIN: "1",
      DATABASE_POOL_MAX: "5",
    },
  },
});
