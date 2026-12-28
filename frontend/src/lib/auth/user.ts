import type { AuthUser, UserRole } from "@/types/auth";

export function isUserRole(value: unknown): value is UserRole {
  return value === "customer" || value === "admin";
}

export interface AuthUserSource {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role?: unknown;
  createdAt: string;
  updatedAt: string;
}

export function toAuthUser(source: AuthUserSource): AuthUser {
  return {
    id: source.id,
    name: source.name,
    email: source.email,
    emailVerified: source.emailVerified,
    image: source.image ?? null,
    // Unknown roles never grant privileges; they fall back to customer.
    role: isUserRole(source.role) ? source.role : "customer",
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
}
