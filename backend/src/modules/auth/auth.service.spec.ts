import "reflect-metadata";
import { Test } from "@nestjs/testing";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AUTH } from "./auth.constants";
import { AuthService } from "./auth.service";

interface GetSessionInput {
  headers: Headers;
  returnHeaders: true;
}

describe("AuthService", () => {
  const getSession = vi.fn<(input: GetSessionInput) => Promise<unknown>>();
  let service: AuthService;

  beforeEach(async () => {
    getSession.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AUTH, useValue: { api: { getSession } } },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it("returns null when there is no valid session", async () => {
    getSession.mockResolvedValue({ headers: new Headers(), response: null });
    const headers = new Headers({ cookie: "session=invalid" });

    await expect(service.getSession(headers)).resolves.toBeNull();
    expect(getSession).toHaveBeenCalledWith({
      headers,
      returnHeaders: true,
    });
  });

  it("maps the session user to safe fields and returns response headers", async () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const updatedAt = new Date("2026-01-02T00:00:00.000Z");
    const responseHeaders = new Headers();
    responseHeaders.append(
      "set-cookie",
      "better-auth.session_token=refreshed; Path=/; HttpOnly",
    );
    getSession.mockResolvedValue({
      headers: responseHeaders,
      response: {
        session: { token: "secret-session-token" },
        user: {
          id: "user-1",
          name: "Ada Customer",
          email: "ada@example.com",
          emailVerified: true,
          image: null,
          role: "admin",
          createdAt,
          updatedAt,
        },
      },
    });

    const session = await service.getSession(new Headers());

    expect(session?.user).toEqual({
      id: "user-1",
      name: "Ada Customer",
      email: "ada@example.com",
      emailVerified: true,
      image: null,
      role: "admin",
      createdAt,
      updatedAt,
    });
    expect(session?.responseHeaders.getSetCookie()).toEqual([
      "better-auth.session_token=refreshed; Path=/; HttpOnly",
    ]);
    expect(session?.user).not.toHaveProperty("token");
    expect(session?.user).not.toHaveProperty("password");
  });

  it("falls back to the customer role for an unrecognized role value", async () => {
    getSession.mockResolvedValue({
      headers: new Headers(),
      response: {
        session: {},
        user: {
          id: "user-2",
          name: "Unsafe Role",
          email: "unsafe@example.com",
          emailVerified: false,
          image: "https://example.com/avatar.png",
          role: "superuser",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
    });

    await expect(service.getSession(new Headers())).resolves.toMatchObject({
      user: { role: "customer", image: "https://example.com/avatar.png" },
    });
  });
});
