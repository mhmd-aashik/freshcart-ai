import type { ZodType } from "zod";

import { API_BASE_PATH, getPublicApiUrl } from "@/lib/auth/config";

import {
  ApiError,
  createInvalidRequestBodyError,
  createInvalidResponseApiError,
  createNetworkApiError,
  getDefaultHttpErrorMessage,
  isAbortError,
  parseApiErrorEnvelope,
} from "./errors";

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type QueryParamValue = string | number | boolean | null | undefined;

export type ApiQueryParams = Record<string, QueryParamValue>;

export type ApiRequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  query?: ApiQueryParams;
  signal?: AbortSignal;
};

export type ApiJsonRequestOptions<T> = ApiRequestOptions & {
  schema: ZodType<T>;
};

function normalizeEndpointPath(path: string): string {
  const withLeadingSlash = path.startsWith("/") ? path : `/${path}`;

  if (withLeadingSlash === API_BASE_PATH) {
    return "";
  }

  if (withLeadingSlash.startsWith(`${API_BASE_PATH}/`)) {
    return withLeadingSlash.slice(API_BASE_PATH.length);
  }

  return withLeadingSlash;
}

function serializeQueryParams(query: ApiQueryParams): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }

    const serialized = String(value);

    if (serialized.length === 0) {
      continue;
    }

    params.append(key, serialized);
  }

  return params.toString();
}

/**
 * Builds a backend URL with the `/api/v1` prefix applied exactly once.
 */
export function buildApiUrl(path: string, query?: ApiQueryParams): string {
  const endpointPath = normalizeEndpointPath(path);
  const url = `${getPublicApiUrl()}${API_BASE_PATH}${endpointPath}`;

  if (!query) {
    return url;
  }

  const queryString = serializeQueryParams(query);
  return queryString.length > 0 ? `${url}?${queryString}` : url;
}

async function parseHttpError(response: Response): Promise<ApiError> {
  let payload: unknown = null;

  try {
    payload = await response.json();
  } catch (error: unknown) {
    if (isAbortError(error)) {
      throw error;
    }
    payload = null;
  }

  const envelope = parseApiErrorEnvelope(payload);

  return new ApiError({
    status: response.status,
    code: envelope?.code ?? `HTTP_${response.status}`,
    message: envelope?.message ?? getDefaultHttpErrorMessage(response.status),
    details: envelope?.details,
    requestId: envelope?.requestId,
    kind: "http",
  });
}

async function executeRequest(
  path: string,
  options: ApiRequestOptions,
): Promise<Response> {
  const headers = new Headers({
    Accept: "application/json",
  });
  let body: string | undefined;

  if (options.body !== undefined) {
    try {
      body = JSON.stringify(options.body);
    } catch {
      throw createInvalidRequestBodyError();
    }
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(buildApiUrl(path, options.query), {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: "include",
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error: unknown) {
    if (isAbortError(error)) {
      throw error;
    }
    throw createNetworkApiError();
  }

  if (!response.ok) {
    throw await parseHttpError(response);
  }

  return response;
}

export async function apiRequestJson<T>(
  path: string,
  options: ApiJsonRequestOptions<T>,
): Promise<T> {
  const response = await executeRequest(path, options);

  if (response.status === 204) {
    throw createInvalidResponseApiError(response.status);
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch (error: unknown) {
    if (isAbortError(error)) {
      throw error;
    }
    throw createInvalidResponseApiError(response.status);
  }

  const parsed = options.schema.safeParse(payload);

  if (!parsed.success) {
    throw createInvalidResponseApiError(response.status);
  }

  return parsed.data;
}

export async function apiRequestVoid(
  path: string,
  options: ApiRequestOptions = {},
): Promise<void> {
  const response = await executeRequest(path, options);

  if (response.status === 204 || response.status === 205) {
    return;
  }

  // A successful empty response is valid for void operations.
  if (response.body === null) {
    return;
  }
}
