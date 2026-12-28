import { afterEach, describe, expect, it, vi } from "vitest";

import {
  ADMIN_ACCESS_PATH,
  AUTH_BASE_PATH,
  getApiUrl,
  getPublicApiUrl,
  USERS_ME_PATH,
} from "./config";

describe("auth config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the local backend origin by default and verifies auth paths", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(getPublicApiUrl()).toBe("http://localhost:4000");
    expect(AUTH_BASE_PATH).toBe("/api/v1/auth");
    expect(ADMIN_ACCESS_PATH).toBe("/api/v1/admin/access-check");
    expect(USERS_ME_PATH).toBe("/api/v1/users/me");
  });

  it("normalizes configured origins and builds API URLs without duplicated slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com///");
    expect(getPublicApiUrl()).toBe("https://api.example.com");
    expect(getApiUrl("/api/v1/auth/get-session")).toBe(
      "https://api.example.com/api/v1/auth/get-session",
    );
    expect(getApiUrl("api/v1/users/me")).toBe(
      "https://api.example.com/api/v1/users/me",
    );
  });
});
