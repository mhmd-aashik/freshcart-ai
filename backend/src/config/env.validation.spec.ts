import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { NodeEnvironment, validateEnv } from "./env.validation";

const TEST_DATABASE_URL = "postgresql://freshcart@localhost:5432/freshcart";
const TEST_BETTER_AUTH_SECRET = "test-only-better-auth-secret-0123456789abcdef";
const TEST_BETTER_AUTH_URL = "http://localhost:4000";

const validEnv = {
  DATABASE_URL: TEST_DATABASE_URL,
  BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: TEST_BETTER_AUTH_URL,
};

describe("validateEnv", () => {
  it("applies defaults when optional variables are absent", () => {
    const env = validateEnv(validEnv);

    expect(env).toMatchObject({
      NODE_ENV: NodeEnvironment.Development,
      PORT: 4000,
      FRONTEND_URL: "http://localhost:3000",
      API_PREFIX: "api/v1",
      SWAGGER_ENABLED: true,
      BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: TEST_BETTER_AUTH_URL,
      DATABASE_URL: TEST_DATABASE_URL,
      DATABASE_POOL_MIN: 2,
      DATABASE_POOL_MAX: 10,
    });
  });

  it("requires DATABASE_URL", () => {
    expect(() =>
      validateEnv({
        BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
        BETTER_AUTH_URL: TEST_BETTER_AUTH_URL,
      }),
    ).toThrow("DATABASE_URL");
  });

  it("requires a valid Better Auth secret and URL", () => {
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        BETTER_AUTH_URL: TEST_BETTER_AUTH_URL,
      }),
    ).toThrow("BETTER_AUTH_SECRET");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        BETTER_AUTH_SECRET: "too-short",
        BETTER_AUTH_URL: TEST_BETTER_AUTH_URL,
      }),
    ).toThrow("BETTER_AUTH_SECRET");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
      }),
    ).toThrow("BETTER_AUTH_URL");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
        BETTER_AUTH_URL: "ftp://localhost:4000",
      }),
    ).toThrow("BETTER_AUTH_URL");
  });

  it("parses environment string values and normalizes origins", () => {
    const env = validateEnv({
      NODE_ENV: "production",
      PORT: "4100",
      FRONTEND_URL: "https://shop.example.com/some/path",
      API_PREFIX: "api/v2",
      SWAGGER_ENABLED: "false",
      BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: "https://api.example.com/base/path",
      DATABASE_URL: "postgres://freshcart@db.example.com:5432/freshcart",
      DATABASE_POOL_MIN: "4",
      DATABASE_POOL_MAX: "20",
    });

    expect(env).toMatchObject({
      NODE_ENV: NodeEnvironment.Production,
      PORT: 4100,
      FRONTEND_URL: "https://shop.example.com",
      API_PREFIX: "api/v2",
      SWAGGER_ENABLED: false,
      BETTER_AUTH_SECRET: TEST_BETTER_AUTH_SECRET,
      BETTER_AUTH_URL: "https://api.example.com",
      DATABASE_URL: "postgres://freshcart@db.example.com:5432/freshcart",
      DATABASE_POOL_MIN: 4,
      DATABASE_POOL_MAX: 20,
    });
  });

  it("rejects the .env.example placeholder secret", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        BETTER_AUTH_SECRET:
          "replace-with-a-strong-random-secret-at-least-32-characters",
      }),
    ).toThrow("BETTER_AUTH_SECRET");
  });

  it("requires https for BETTER_AUTH_URL in production", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        NODE_ENV: "production",
        BETTER_AUTH_URL: "http://api.example.com",
      }),
    ).toThrow("BETTER_AUTH_URL");
  });

  it("rejects invalid port and frontend URL values", () => {
    expect(() => validateEnv({ ...validEnv, PORT: "not-a-port" })).toThrow(
      "PORT",
    );
    expect(() => validateEnv({ ...validEnv, PORT: "70000" })).toThrow("PORT");
    expect(() =>
      validateEnv({ ...validEnv, FRONTEND_URL: "not-a-url" }),
    ).toThrow("FRONTEND_URL");
    expect(() =>
      validateEnv({ ...validEnv, FRONTEND_URL: "ftp://example.com" }),
    ).toThrow("FRONTEND_URL");
  });

  it("rejects non-boolean SWAGGER_ENABLED values", () => {
    expect(() => validateEnv({ ...validEnv, SWAGGER_ENABLED: "yes" })).toThrow(
      "SWAGGER_ENABLED",
    );
  });

  it("rejects invalid database configuration", () => {
    expect(() =>
      validateEnv({ ...validEnv, DATABASE_URL: "mysql://localhost/freshcart" }),
    ).toThrow("DATABASE_URL");
    expect(() => validateEnv({ ...validEnv, DATABASE_POOL_MIN: "-1" })).toThrow(
      "DATABASE_POOL_MIN",
    );
    expect(() => validateEnv({ ...validEnv, DATABASE_POOL_MAX: "0" })).toThrow(
      "DATABASE_POOL_MAX",
    );
    expect(() =>
      validateEnv({
        ...validEnv,
        DATABASE_POOL_MIN: "10",
        DATABASE_POOL_MAX: "5",
      }),
    ).toThrow("DATABASE_POOL_MIN");
  });
});
