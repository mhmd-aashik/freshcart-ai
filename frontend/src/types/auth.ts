import type {
  LoginFormValues,
  RegisterFormValues,
} from "@/lib/validation/auth";

export type { LoginFormValues, RegisterFormValues };

export type AuthSubmitHandler<TValues> = (
  values: TValues,
) => Promise<void> | void;

export type LoginSubmitHandler = AuthSubmitHandler<LoginFormValues>;
export type RegisterSubmitHandler = AuthSubmitHandler<RegisterFormValues>;
