import type { Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

import {
  AUTH_BODY_SIZE_LIMIT_BYTES,
  authBodyLimitMiddleware,
} from "./auth-body-limit.middleware";

function createResponse(): {
  response: Response;
  status: ReturnType<typeof vi.fn>;
  json: ReturnType<typeof vi.fn>;
} {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  return {
    response: { status } as unknown as Response,
    status,
    json,
  };
}

describe("authBodyLimitMiddleware", () => {
  it("allows GET requests without a Content-Length header", () => {
    const next = vi.fn();
    const request = {
      method: "GET",
      headers: {},
    } as unknown as Request;

    authBodyLimitMiddleware(request, createResponse().response, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("allows bodies within the size limit", () => {
    const next = vi.fn();
    const request = {
      method: "POST",
      headers: { "content-length": String(AUTH_BODY_SIZE_LIMIT_BYTES) },
    } as unknown as Request;

    authBodyLimitMiddleware(request, createResponse().response, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("rejects oversized bodies with 413 PAYLOAD_TOO_LARGE", () => {
    const next = vi.fn();
    const { response, status, json } = createResponse();
    const request = {
      method: "POST",
      headers: {
        "content-length": String(AUTH_BODY_SIZE_LIMIT_BYTES + 1),
        "x-request-id": "req-413",
      },
    } as unknown as Request;

    authBodyLimitMiddleware(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(413);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: "PAYLOAD_TOO_LARGE",
        message: "Request body is too large",
        requestId: "req-413",
      },
    });
  });

  it("allows bodyless requests without Content-Length", () => {
    const next = vi.fn();
    const request = {
      method: "POST",
      headers: {},
    } as unknown as Request;

    authBodyLimitMiddleware(request, createResponse().response, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it("rejects chunked requests without Content-Length", () => {
    const next = vi.fn();
    const { response, status, json } = createResponse();
    const request = {
      method: "POST",
      headers: {
        "transfer-encoding": "chunked",
        "x-request-id": "req-411",
      },
    } as unknown as Request;

    authBodyLimitMiddleware(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(411);
    expect(json).toHaveBeenCalledWith({
      error: {
        code: "LENGTH_REQUIRED",
        message: "Content-Length header is required",
        requestId: "req-411",
      },
    });
  });

  it("rejects invalid Content-Length values", () => {
    const next = vi.fn();
    const { response, status } = createResponse();
    const request = {
      method: "POST",
      headers: { "content-length": "not-a-number" },
    } as unknown as Request;

    authBodyLimitMiddleware(request, response, next);

    expect(next).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(400);
  });
});
