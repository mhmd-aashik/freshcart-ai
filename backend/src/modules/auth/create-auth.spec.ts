import "reflect-metadata";
import { describe, expect, it } from "vitest";

import { NodeEnvironment } from "../../config/env.validation";
import type { Database } from "../../database/database.types";
import { AUTH_CLIENT_IP_HEADER } from "./auth.constants";
import { createAuth, getAuthBasePath } from "./create-auth";

const fakeDb = {} as Database;

const createAuthWithEnvironment = (
  nodeEnv: NodeEnvironment,
  apiPrefix = "api/v1",
  betterAuthUrl = "http://localhost:4000",
) =>
  createAuth(fakeDb, {
    nodeEnv,
    apiPrefix,
    frontendUrl: "http://localhost:3000",
    betterAuthUrl,
    betterAuthSecret: "test-only-better-auth-secret-0123456789abcdef",
  });

describe("getAuthBasePath", () => {
  it("derives the auth base path from the API prefix", () => {
    expect(getAuthBasePath("api/v1")).toBe("/api/v1/auth");
    expect(getAuthBasePath("api/v2")).toBe("/api/v2/auth");
  });
});

describe("createAuth", () => {
  it("configures cookie sessions, trusted origins, CSRF protection, and auth rate limits", async () => {
    const auth = createAuthWithEnvironment(NodeEnvironment.Development);
    const options = auth.options;

    expect(options.basePath).toBe("/api/v1/auth");
    expect(options.baseURL).toBe("http://localhost:4000");
    expect(options.trustedOrigins).toEqual(["http://localhost:3000"]);
    expect(options.emailAndPassword).toMatchObject({
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    });
    expect(options.session).toMatchObject({
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    });
    expect(options.rateLimit).toMatchObject({
      enabled: true,
      storage: "memory",
    });
    expect(options.advanced?.disableOriginCheck).toBe(false);
    expect("disableCSRFCheck" in (options.advanced ?? {})).toBe(false);
    expect(options.advanced?.ipAddress).toEqual({
      ipAddressHeaders: [AUTH_CLIENT_IP_HEADER],
    });
    expect(options.advanced?.defaultCookieAttributes).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: false,
    });
    expect(options.advanced?.useSecureCookies).toBe(false);
    await auth.$context;
  });

  it("keeps origin checks enabled in the test environment", async () => {
    const auth = createAuthWithEnvironment(NodeEnvironment.Test);
    expect(auth.options.advanced?.disableOriginCheck).toBe(false);
    await auth.$context;
  });

  it("marks the role field as server-managed with a customer default", async () => {
    const auth = createAuthWithEnvironment(NodeEnvironment.Development);
    const roleField = auth.options.user?.additionalFields?.["role"];

    expect(roleField).toMatchObject({
      type: "string",
      required: true,
      defaultValue: "customer",
      input: false,
    });
    await auth.$context;
  });

  it("enables secure cookies in production", async () => {
    const auth = createAuthWithEnvironment(
      NodeEnvironment.Production,
      "api/v1",
      "https://api.example.com",
    );
    const options = auth.options;

    expect(options.advanced?.useSecureCookies).toBe(true);
    expect(options.advanced?.defaultCookieAttributes).toMatchObject({
      httpOnly: true,
      sameSite: "lax",
      secure: true,
    });
    await auth.$context;
  });
});
