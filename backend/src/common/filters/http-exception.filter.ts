import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Request, Response } from "express";
import { getRequestId } from "../middleware/request-id.middleware";

interface ErrorDetail {
  field?: string;
  message: string;
}

interface ResolvedError {
  status: number;
  code: string;
  message: string;
  details?: ErrorDetail[];
}

const STATUS_CODES: Partial<Record<number, string>> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  405: "METHOD_NOT_ALLOWED",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  415: "UNSUPPORTED_MEDIA_TYPE",
  422: "UNPROCESSABLE_ENTITY",
  429: "TOO_MANY_REQUESTS",
  500: "INTERNAL_SERVER_ERROR",
  503: "SERVICE_UNAVAILABLE",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toErrorDetails = (rawDetails: unknown[]): ErrorDetail[] =>
  rawDetails.map((item) => {
    if (!isRecord(item)) {
      return { message: String(item) };
    }
    const field = typeof item["field"] === "string" ? item["field"] : undefined;
    const message =
      typeof item["message"] === "string" ? item["message"] : "Invalid value";
    return field ? { field, message } : { message };
  });

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    if (response.headersSent) {
      return;
    }
    const requestId = getRequestId(request);
    const resolved = this.resolveException(exception);

    const error: Record<string, unknown> = {
      code: resolved.code,
      message: resolved.message,
      ...(resolved.details ? { details: resolved.details } : {}),
      requestId,
    };

    if (resolved.status >= 500) {
      this.logger.error({
        message: "Unhandled server error",
        code: resolved.code,
        method: request.method,
        path: request.originalUrl,
        requestId,
        exceptionName:
          exception instanceof Error ? exception.name : typeof exception,
      });
    }

    response.status(resolved.status).json({ error });
  }

  private resolveException(exception: unknown): ResolvedError {
    if (!(exception instanceof HttpException)) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      };
    }

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();
    const defaultCode = STATUS_CODES[status] ?? "HTTP_ERROR";

    if (status >= 500) {
      return {
        status,
        code: STATUS_CODES[status] ?? "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      };
    }

    if (typeof exceptionResponse === "string") {
      return { status, code: defaultCode, message: exceptionResponse };
    }

    if (!isRecord(exceptionResponse)) {
      return { status, code: defaultCode, message: exception.message };
    }

    const code =
      typeof exceptionResponse["code"] === "string"
        ? exceptionResponse["code"]
        : defaultCode;
    const rawMessage = exceptionResponse["message"];
    const rawDetails = exceptionResponse["details"];

    let message: string;
    let details: ErrorDetail[] | undefined;

    if (typeof rawMessage === "string") {
      message = rawMessage;
    } else if (Array.isArray(rawMessage)) {
      message = "Validation failed";
      details = rawMessage.map((item) => ({ message: String(item) }));
    } else {
      message = exception.message;
    }

    if (Array.isArray(rawDetails)) {
      details = toErrorDetails(rawDetails);
    }

    return details
      ? { status, code, message, details }
      : { status, code, message };
  }
}
