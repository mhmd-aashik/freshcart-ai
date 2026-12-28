import type {
  LoginFormValues,
  RegisterFormValues,
} from "@/lib/validation/auth";

export type { LoginFormValues, RegisterFormValues };

export type UserRole = "customer" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export type AuthSubmitHandler<TValues> = (
  values: TValues,
) => Promise<void> | void;

export type LoginSubmitHandler = AuthSubmitHandler<LoginFormValues>;
export type RegisterSubmitHandler = AuthSubmitHandler<RegisterFormValues>;

export type ServerAuthState =
  | { status: "authenticated"; user: AuthUser }
  | { status: "unauthenticated" }
  | { status: "error" };

export type AdminAccessState =
  | { status: "allowed"; userId: string; role: "admin" }
  | { status: "unauthenticated" }
  | { status: "forbidden" }
  | { status: "error" };
