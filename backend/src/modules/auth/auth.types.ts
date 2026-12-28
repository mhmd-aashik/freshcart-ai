import type { Request } from "express";

import { USER_ROLE_VALUES, type UserRole } from "../../database/schema/auth";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export interface AuthenticatedSession {
  user: AuthenticatedUser;
  responseHeaders: Headers;
}

export interface SessionUserSource {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: unknown;
  createdAt: Date;
  updatedAt: Date;
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLE_VALUES as readonly string[]).includes(value)
  );
}

export function toAuthenticatedUser(
  user: SessionUserSource,
): AuthenticatedUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    image: user.image ?? null,
    // Unknown roles are never granted privileges; they fall back to customer.
    role: isUserRole(user.role) ? user.role : "customer",
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
