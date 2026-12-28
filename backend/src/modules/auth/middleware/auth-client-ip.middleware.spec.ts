import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

import { AUTH_CLIENT_IP_HEADER } from "../auth.constants";
import { authClientIpMiddleware } from "./auth-client-ip.middleware";

describe("authClientIpMiddleware", () => {
  it("overwrites client-supplied IP headers with the socket address", () => {
    const next = vi.fn();
    const request = {
      headers: {
        "x-forwarded-for": "198.51.100.7",
        [AUTH_CLIENT_IP_HEADER]: "203.0.113.9",
      },
      socket: { remoteAddress: "192.0.2.10" },
    } as unknown as Request;

    authClientIpMiddleware(request, {} as Response, next);

    expect(request.headers[AUTH_CLIENT_IP_HEADER]).toBe("192.0.2.10");
    expect(next).toHaveBeenCalledTimes(1);
  });

  it("removes the header when the socket address is unavailable", () => {
    const next = vi.fn();
    const request = {
      headers: { [AUTH_CLIENT_IP_HEADER]: "203.0.113.9" },
      socket: {},
    } as unknown as Request;

    authClientIpMiddleware(request, {} as Response, next);

    expect(request.headers[AUTH_CLIENT_IP_HEADER]).toBeUndefined();
    expect(next).toHaveBeenCalledTimes(1);
  });
});
