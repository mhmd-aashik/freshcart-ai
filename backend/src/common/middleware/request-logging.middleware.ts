import { Logger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";
import { getRequestId } from "./request-id.middleware";

const logger = new Logger("HttpRequest");

export function requestLoggingMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();

  response.on("finish", () => {
    logger.log({
      message: "HTTP request completed",
      method: request.method,
      path: request.originalUrl,
      statusCode: response.statusCode,
      durationMs: Date.now() - startedAt,
      requestId: getRequestId(request),
    });
  });

  next();
}
