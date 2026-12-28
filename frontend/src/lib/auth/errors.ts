export class AuthFormError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthFormError";
  }
}

export type AuthAction = "login" | "register" | "logout";

const AUTH_ERROR_MESSAGES = {
  invalidCredentials: "Invalid email or password.",
  duplicateEmail:
    "An account with this email already exists. Try signing in instead.",
  invalidRequest: "Please check your details and try again.",
  forbidden:
    "This request could not be verified. Please refresh the page and try again.",
  rateLimited: "Too many attempts. Please wait a moment and try again.",
  serverError: "Something went wrong on our side. Please try again.",
  networkError:
    "We couldn't reach the server. Check your connection and try again.",
  sessionError: "We couldn't verify your session. Please sign in again.",
  generic: "We couldn't complete that request right now. Please try again.",
} as const;

function readRecord(error: unknown): Record<string, unknown> | null {
  if (typeof error !== "object" || error === null || Array.isArray(error)) {
    return null;
  }
  return error as Record<string, unknown>;
}

function readStatus(error: unknown): number | null {
  const record = readRecord(error);
  if (!record) {
    return null;
  }
  const status = record["status"];
  return typeof status === "number" && Number.isFinite(status) ? status : null;
}

function readCode(error: unknown): string | null {
  const record = readRecord(error);
  if (!record) {
    return null;
  }
  const code = record["code"];
  return typeof code === "string" ? code : null;
}

export function mapAuthError(error: unknown, action: AuthAction): string {
  const status = readStatus(error);
  const code = readCode(error);

  if (
    action === "register" &&
    (status === 422 ||
      code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
      code === "USER_ALREADY_EXISTS")
  ) {
    return AUTH_ERROR_MESSAGES.duplicateEmail;
  }

  switch (status) {
    case 400:
      return AUTH_ERROR_MESSAGES.invalidRequest;
    case 401:
      return action === "login"
        ? AUTH_ERROR_MESSAGES.invalidCredentials
        : AUTH_ERROR_MESSAGES.sessionError;
    case 403:
      return AUTH_ERROR_MESSAGES.forbidden;
    case 429:
      return AUTH_ERROR_MESSAGES.rateLimited;
    default:
      if (status === null || status === 0) {
        return AUTH_ERROR_MESSAGES.networkError;
      }
      if (status >= 500) {
        return AUTH_ERROR_MESSAGES.serverError;
      }
      return AUTH_ERROR_MESSAGES.generic;
  }
}
