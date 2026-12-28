import { cookies } from "next/headers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getServerAdminAccess, getServerSession } from "./server";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

const fetchMock = vi.fn();

function mockCookieStore(value: string): void {
  vi.mocked(cookies).mockResolvedValue({
    toString: () => value,
  } as unknown as Awaited<ReturnType<typeof cookies>>);
}

function mockResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response;
}

const sessionPayload = {
  session: {
    id: "session-1",
    token: "should-not-be-exposed",
    expiresAt: "2026-12-28T00:00:00.000Z",
  },
  user: {
    id: "user-1",
    name: "Ada Lovelace",
    email: "ada@example.com",
    emailVerified: true,
    image: null,
    role: "admin",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  },
};

describe("getServerSession", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns unauthenticated without calling the backend when no cookie exists", async () => {
    mockCookieStore("");
    await expect(getServerSession()).resolves.toEqual({
      status: "unauthenticated",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards the cookie to the read-only get-session endpoint and maps safe fields", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValue(mockResponse(200, sessionPayload));

    const result = await getServerSession();

    expect(result).toEqual({
      status: "authenticated",
      user: {
        id: "user-1",
        name: "Ada Lovelace",
        email: "ada@example.com",
        emailVerified: true,
        image: null,
        role: "admin",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-02T00:00:00.000Z",
      },
    });
    expect(JSON.stringify(result)).not.toContain("should-not-be-exposed");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      "http://localhost:4000/api/v1/auth/get-session?disableRefresh=true",
    );
    expect(init.method).toBe("GET");
    expect(init.cache).toBe("no-store");
    expect(init.headers).toMatchObject({
      Accept: "application/json",
      Cookie: "better-auth.session_token=abc",
    });
  });

  it("maps unknown roles to customer", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValue(
      mockResponse(200, {
        ...sessionPayload,
        user: { ...sessionPayload.user, role: "superuser" },
      }),
    );

    await expect(getServerSession()).resolves.toMatchObject({
      status: "authenticated",
      user: { role: "customer" },
    });
  });

  it("treats null and 401 responses as unauthenticated", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValueOnce(mockResponse(200, null));
    await expect(getServerSession()).resolves.toEqual({
      status: "unauthenticated",
    });

    fetchMock.mockResolvedValueOnce(mockResponse(401, {}));
    await expect(getServerSession()).resolves.toEqual({
      status: "unauthenticated",
    });
  });

  it("returns error for invalid payloads, HTTP failures, and network errors", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValueOnce(mockResponse(200, { user: { id: 1 } }));
    await expect(getServerSession()).resolves.toEqual({ status: "error" });

    fetchMock.mockResolvedValueOnce(mockResponse(500, {}));
    await expect(getServerSession()).resolves.toEqual({ status: "error" });

    fetchMock.mockRejectedValueOnce(new Error("network down"));
    await expect(getServerSession()).resolves.toEqual({ status: "error" });
  });
});

describe("getServerAdminAccess", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns unauthenticated without calling the backend when no cookie exists", async () => {
    mockCookieStore("");
    await expect(getServerAdminAccess()).resolves.toEqual({
      status: "unauthenticated",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("calls the backend admin guard with the forwarded cookie", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValue(
      mockResponse(200, {
        authorized: true,
        userId: "admin-1",
        role: "admin",
      }),
    );

    await expect(getServerAdminAccess()).resolves.toEqual({
      status: "allowed",
      userId: "admin-1",
      role: "admin",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:4000/api/v1/admin/access-check");
    expect(init.cache).toBe("no-store");
    expect(init.headers).toMatchObject({
      Cookie: "better-auth.session_token=abc",
    });
  });

  it("maps 401 to unauthenticated and 403 to forbidden", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValueOnce(mockResponse(401, {}));
    await expect(getServerAdminAccess()).resolves.toEqual({
      status: "unauthenticated",
    });

    fetchMock.mockResolvedValueOnce(mockResponse(403, {}));
    await expect(getServerAdminAccess()).resolves.toEqual({
      status: "forbidden",
    });
  });

  it("returns error for invalid payloads and network errors", async () => {
    mockCookieStore("better-auth.session_token=abc");
    fetchMock.mockResolvedValueOnce(mockResponse(200, { authorized: false }));
    await expect(getServerAdminAccess()).resolves.toEqual({ status: "error" });

    fetchMock.mockRejectedValueOnce(new Error("network down"));
    await expect(getServerAdminAccess()).resolves.toEqual({ status: "error" });
  });
});
