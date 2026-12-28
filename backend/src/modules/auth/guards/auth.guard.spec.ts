import "reflect-metadata";
import { type ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthService } from "../auth.service";
import type {
  AuthenticatedRequest,
  AuthenticatedSession,
  AuthenticatedUser,
} from "../auth.types";
import { Public } from "../decorators/public.decorator";
import { AuthGuard } from "./auth.guard";

class TestController {
  @Public()
  publicHandler(this: void): void {}

  protectedHandler(this: void): void {}
}

interface MockResponse {
  append: ReturnType<typeof vi.fn>;
}

const createContext = (
  request: AuthenticatedRequest,
  handler: () => void,
  response: MockResponse = { append: vi.fn() },
): ExecutionContext =>
  ({
    getHandler: () => handler,
    getClass: () => TestController,
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  }) as unknown as ExecutionContext;

const createUser = (): AuthenticatedUser => ({
  id: "user-1",
  name: "Ada Customer",
  email: "ada@example.com",
  emailVerified: true,
  image: null,
  role: "customer",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

describe("AuthGuard", () => {
  const getSession =
    vi.fn<(headers: Headers) => Promise<AuthenticatedSession | null>>();
  let guard: AuthGuard;

  beforeEach(() => {
    getSession.mockReset();
    guard = new AuthGuard(
      { getSession } as unknown as AuthService,
      new Reflector(),
    );
  });

  it("allows routes marked with @Public without checking the session", async () => {
    const request = { headers: {} } as AuthenticatedRequest;
    const context = createContext(
      request,
      TestController.prototype.publicHandler,
    );

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(getSession).not.toHaveBeenCalled();
  });

  it("throws 401 UNAUTHORIZED when the session is missing", async () => {
    getSession.mockResolvedValue(null);
    const request = { headers: {} } as AuthenticatedRequest;
    const context = createContext(
      request,
      TestController.prototype.protectedHandler,
    );

    const result = guard.canActivate(context);
    await expect(result).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(result).rejects.toMatchObject({
      response: { code: "UNAUTHORIZED" },
    });
  });

  it("attaches the authenticated user and forwards refreshed cookies", async () => {
    const user = createUser();
    const responseHeaders = new Headers();
    responseHeaders.append(
      "set-cookie",
      "better-auth.session_token=refreshed; Path=/; HttpOnly",
    );
    getSession.mockResolvedValue({ user, responseHeaders });
    const request = {
      headers: { cookie: "better-auth.session_token=abc" },
    } as unknown as AuthenticatedRequest;
    const response: MockResponse = { append: vi.fn() };
    const context = createContext(
      request,
      TestController.prototype.protectedHandler,
      response,
    );

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual(user);
    expect(response.append).toHaveBeenCalledWith(
      "Set-Cookie",
      "better-auth.session_token=refreshed; Path=/; HttpOnly",
    );
    const passedHeaders = getSession.mock.calls[0]?.[0];
    expect(passedHeaders?.get("cookie")).toBe("better-auth.session_token=abc");
  });
});
