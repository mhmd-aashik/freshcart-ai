import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { NodeEnvironment, validateEnv } from "./env.validation";

const TEST_DATABASE_URL = "postgresql://freshcart@localhost:5432/freshcart";

describe("validateEnv", () => {
  it("applies defaults when optional variables are absent", () => {
    const env = validateEnv({ DATABASE_URL: TEST_DATABASE_URL });

    expect(env).toMatchObject({
      NODE_ENV: NodeEnvironment.Development,
      PORT: 4000,
      FRONTEND_URL: "http://localhost:3000",
      API_PREFIX: "api/v1",
      SWAGGER_ENABLED: true,
      DATABASE_URL: TEST_DATABASE_URL,
      DATABASE_POOL_MIN: 2,
      DATABASE_POOL_MAX: 10,
    });
  });

  it("requires DATABASE_URL", () => {
    expect(() => validateEnv({})).toThrow("DATABASE_URL");
  });

  it("parses environment string values and normalizes the frontend origin", () => {
    const env = validateEnv({
      NODE_ENV: "production",
      PORT: "4100",
      FRONTEND_URL: "https://shop.example.com/some/path",
      API_PREFIX: "api/v2",
      SWAGGER_ENABLED: "false",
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
      DATABASE_URL: "postgres://freshcart@db.example.com:5432/freshcart",
      DATABASE_POOL_MIN: 4,
      DATABASE_POOL_MAX: 20,
    });
  });

  it("rejects invalid port and frontend URL values", () => {
    expect(() => validateEnv({ PORT: "not-a-port" })).toThrow("PORT");
    expect(() => validateEnv({ PORT: "70000" })).toThrow("PORT");
    expect(() => validateEnv({ FRONTEND_URL: "not-a-url" })).toThrow(
      "FRONTEND_URL",
    );
    expect(() => validateEnv({ FRONTEND_URL: "ftp://example.com" })).toThrow(
      "FRONTEND_URL",
    );
  });

  it("rejects non-boolean SWAGGER_ENABLED values", () => {
    expect(() => validateEnv({ SWAGGER_ENABLED: "yes" })).toThrow(
      "SWAGGER_ENABLED",
    );
  });

  it("rejects invalid database configuration", () => {
    expect(() =>
      validateEnv({ DATABASE_URL: "mysql://localhost/freshcart" }),
    ).toThrow("DATABASE_URL");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        DATABASE_POOL_MIN: "-1",
      }),
    ).toThrow("DATABASE_POOL_MIN");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        DATABASE_POOL_MAX: "0",
      }),
    ).toThrow("DATABASE_POOL_MAX");
    expect(() =>
      validateEnv({
        DATABASE_URL: TEST_DATABASE_URL,
        DATABASE_POOL_MIN: "10",
        DATABASE_POOL_MAX: "5",
      }),
    ).toThrow("DATABASE_POOL_MIN");
  });
});
