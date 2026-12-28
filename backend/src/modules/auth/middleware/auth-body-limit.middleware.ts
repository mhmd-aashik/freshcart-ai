import type { NextFunction, Request, Response } from "express";

import { getRequestId } from "../../../common/middleware/request-id.middleware";

export const AUTH_BODY_SIZE_LIMIT_BYTES = 100 * 1024;

function sendError(
  request: Request,
  response: Response,
  status: number,
  code: string,
  message: string,
): void {
  response.status(status).json({
    error: { code, message, requestId: getRequestId(request) },
  });
}

/**
 * Rejects oversized authentication payloads before Better Auth reads the raw
 * request stream. Bodyless requests are allowed; chunked bodies without a
 * declared Content-Length are rejected rather than forwarded unbounded.
 */
export function authBodyLimitMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  if (
    request.method === "GET" ||
    request.method === "HEAD" ||
    request.method === "OPTIONS"
  ) {
    next();
    return;
  }

  const rawContentLength = request.headers["content-length"];
  if (rawContentLength === undefined) {
    if (request.headers["transfer-encoding"] !== undefined) {
      sendError(
        request,
        response,
        411,
        "LENGTH_REQUIRED",
        "Content-Length header is required",
      );
      return;
    }
    next();
    return;
  }

  const contentLength = Number(
    Array.isArray(rawContentLength) ? rawContentLength[0] : rawContentLength,
  );
  if (!Number.isSafeInteger(contentLength) || contentLength < 0) {
    sendError(
      request,
      response,
      400,
      "BAD_REQUEST",
      "Invalid Content-Length header",
    );
    return;
  }
  if (contentLength > AUTH_BODY_SIZE_LIMIT_BYTES) {
    sendError(
      request,
      response,
      413,
      "PAYLOAD_TOO_LARGE",
      "Request body is too large",
    );
    return;
  }

  next();
}
