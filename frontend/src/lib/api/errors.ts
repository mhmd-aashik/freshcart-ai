import { z } from "zod";

export type ApiErrorDetail = {
  field?: string;
  message: string;
};

export type ApiErrorKind =
  "http" | "network" | "invalid-response" | "invalid-request";

export type ApiErrorInit = {
  status: number | null;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
  requestId?: string;
  kind: ApiErrorKind;
};

export class ApiError extends Error {
  readonly status: number | null;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly requestId?: string;
  readonly kind: ApiErrorKind;

  constructor(init: ApiErrorInit) {
    super(init.message);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.details = init.details ?? [];
    this.requestId = init.requestId;
    this.kind = init.kind;
  }
}

const apiErrorDetailSchema = z.object({
  field: z.string().optional(),
  message: z.string(),
});

const apiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(apiErrorDetailSchema).optional(),
    requestId: z.string().optional(),
  }),
});

export type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelopeSchema>["error"];

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === "AbortError";
  }

  return error instanceof Error && error.name === "AbortError";
}

export function parseApiErrorEnvelope(
  payload: unknown,
): ApiErrorEnvelope | null {
  const parsed = apiErrorEnvelopeSchema.safeParse(payload);
  return parsed.success ? parsed.data.error : null;
}

const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "The request was invalid.",
  401: "Authentication is required.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "The request conflicts with the current state.",
  429: "Too many requests. Please try again later.",
};

export function getDefaultHttpErrorMessage(status: number): string {
  if (status >= 500) {
    return "Something went wrong on our side. Please try again.";
  }

  return HTTP_STATUS_MESSAGES[status] ?? "The request could not be completed.";
}

export function createNetworkApiError(): ApiError {
  return new ApiError({
    status: null,
    code: "NETWORK_ERROR",
    message:
      "We couldn't reach the server. Check your connection and try again.",
    kind: "network",
  });
}

export function createInvalidResponseApiError(status: number): ApiError {
  return new ApiError({
    status,
    code: "INVALID_RESPONSE",
    message: "We received an unexpected response from the server.",
    kind: "invalid-response",
  });
}

export function createInvalidRequestBodyError(): ApiError {
  return new ApiError({
    status: null,
    code: "INVALID_REQUEST_BODY",
    message: "The request could not be sent.",
    kind: "invalid-request",
  });
}
