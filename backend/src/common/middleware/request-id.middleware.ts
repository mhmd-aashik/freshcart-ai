import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export function getRequestId(request: Request): string {
  const header = request.headers["x-request-id"];
  return typeof header === "string" ? header : randomUUID();
}

export function requestIdMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const incoming = request.headers["x-request-id"];
  const requestId =
    typeof incoming === "string" && REQUEST_ID_PATTERN.test(incoming)
      ? incoming
      : randomUUID();

  request.headers["x-request-id"] = requestId;
  response.setHeader("x-request-id", requestId);
  next();
}
