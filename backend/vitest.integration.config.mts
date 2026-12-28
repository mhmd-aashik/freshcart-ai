import { existsSync } from "node:fs";
import { resolve } from "node:path";

import swc from "unplugin-swc";
import { defineConfig } from "vitest/config";

// Integration tests run against the local database configured in backend/.env.
// Existing process environment variables take precedence over the file.
const envFilePath = resolve(process.cwd(), ".env");
if (existsSync(envFilePath)) {
  process.loadEnvFile(envFilePath);
}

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
    env: {
      NODE_ENV: "test",
      PORT: "4000",
      FRONTEND_URL: "http://localhost:3000",
      API_PREFIX: "api/v1",
      SWAGGER_ENABLED: "true",
      BETTER_AUTH_SECRET: "test-only-better-auth-secret-0123456789abcdef",
      BETTER_AUTH_URL: "http://localhost:4000",
      DATABASE_URL:
        process.env["DATABASE_URL"] ??
        "postgresql://freshcart@localhost:5432/freshcart",
      DATABASE_POOL_MIN: "1",
      DATABASE_POOL_MAX: "5",
    },
  },
});
