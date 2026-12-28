import "reflect-metadata";
import { describe, expect, it } from "vitest";
import { NodeEnvironment, validateEnv } from "./env.validation";

describe("validateEnv", () => {
  it("applies defaults when variables are absent", () => {
    const env = validateEnv({});

    expect(env).toMatchObject({
      NODE_ENV: NodeEnvironment.Development,
      PORT: 4000,
      FRONTEND_URL: "http://localhost:3000",
      API_PREFIX: "api/v1",
      SWAGGER_ENABLED: true,
    });
  });

  it("parses environment string values and normalizes the frontend origin", () => {
    const env = validateEnv({
      NODE_ENV: "production",
      PORT: "4100",
      FRONTEND_URL: "https://shop.example.com/some/path",
      API_PREFIX: "api/v2",
      SWAGGER_ENABLED: "false",
    });

    expect(env).toMatchObject({
      NODE_ENV: NodeEnvironment.Production,
      PORT: 4100,
      FRONTEND_URL: "https://shop.example.com",
      API_PREFIX: "api/v2",
      SWAGGER_ENABLED: false,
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
});
