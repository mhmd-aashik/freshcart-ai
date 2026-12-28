import { cookies } from "next/headers";
import { z } from "zod";

import { ADMIN_ACCESS_PATH, AUTH_BASE_PATH, getApiUrl } from "./config";
import { toAuthUser } from "./user";
import type { AdminAccessState, ServerAuthState } from "@/types/auth";

const REQUEST_TIMEOUT_MS = 5_000;

const sessionResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    emailVerified: z.boolean(),
    image: z.string().nullable().optional(),
    role: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
  }),
});

const adminAccessSchema = z.object({
  authorized: z.literal(true),
  userId: z.string(),
  role: z.literal("admin"),
});

async function getCookieHeader(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.toString();
}

async function requestBackend(
  path: string,
  cookieHeader: string,
): Promise<Response> {
  return fetch(getApiUrl(path), {
    method: "GET",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      Cookie: cookieHeader,
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

/**
 * Server-only session verification. Reads the incoming session cookie and
 * verifies it against the backend Better Auth endpoint without refreshing it
 * from a Server Component render.
 */
export async function getServerSession(): Promise<ServerAuthState> {
  try {
    const cookieHeader = await getCookieHeader();
    if (!cookieHeader) {
      return { status: "unauthenticated" };
    }

    const response = await requestBackend(
      `${AUTH_BASE_PATH}/get-session?disableRefresh=true`,
      cookieHeader,
    );
    if (response.status === 401 || response.status === 403) {
      return { status: "unauthenticated" };
    }
    if (!response.ok) {
      return { status: "error" };
    }

    const payload: unknown = await response.json();
    if (payload === null) {
      return { status: "unauthenticated" };
    }

    const parsed = sessionResponseSchema.safeParse(payload);
    if (!parsed.success) {
      return { status: "error" };
    }

    const user = parsed.data.user;
    return {
      status: "authenticated",
      user: toAuthUser({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image ?? null,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      }),
    };
  } catch {
    return { status: "error" };
  }
}

/**
 * Server-only admin verification. Calls the backend admin guard so the API
 * independently enforces authorization for the protected admin route.
 */
export async function getServerAdminAccess(): Promise<AdminAccessState> {
  try {
    const cookieHeader = await getCookieHeader();
    if (!cookieHeader) {
      return { status: "unauthenticated" };
    }

    const response = await requestBackend(ADMIN_ACCESS_PATH, cookieHeader);
    if (response.status === 401) {
      return { status: "unauthenticated" };
    }
    if (response.status === 403) {
      return { status: "forbidden" };
    }
    if (!response.ok) {
      return { status: "error" };
    }

    const payload: unknown = await response.json();
    const parsed = adminAccessSchema.safeParse(payload);
    if (!parsed.success) {
      return { status: "error" };
    }

    return {
      status: "allowed",
      userId: parsed.data.userId,
      role: parsed.data.role,
    };
  } catch {
    return { status: "error" };
  }
}
