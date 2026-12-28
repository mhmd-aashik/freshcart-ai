import { z } from "zod";

/**
 * Client-side password policy mirrored from the backend auth configuration
 * (`AUTH_PASSWORD_MIN_LENGTH` / `AUTH_PASSWORD_MAX_LENGTH`). Verified against
 * the Phase 07A backend; re-verify during Phase 07C integration.
 */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

export const FULL_NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;

const emailField = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value.length === 0) {
      ctx.addIssue({ code: "custom", message: "Email address is required" });
      return;
    }
    if (value.length > EMAIL_MAX_LENGTH) {
      ctx.addIssue({
        code: "custom",
        message: `Email address must be ${EMAIL_MAX_LENGTH} characters or fewer`,
      });
      return;
    }
    if (!z.email().safeParse(value).success) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid email address",
      });
    }
  });

const passwordField = z.string().superRefine((value, ctx) => {
  if (value.length === 0) {
    ctx.addIssue({ code: "custom", message: "Password is required" });
    return;
  }
  if (value.length < PASSWORD_MIN_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
    });
    return;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password must be no more than ${PASSWORD_MAX_LENGTH} characters`,
    });
  }
});

const confirmPasswordField = z.string().superRefine((value, ctx) => {
  if (value.length === 0) {
    ctx.addIssue({ code: "custom", message: "Please confirm your password" });
    return;
  }
  if (value.length > PASSWORD_MAX_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Password must be no more than ${PASSWORD_MAX_LENGTH} characters`,
    });
  }
});

export const loginSchema = z.object({
  email: emailField,
  password: passwordField,
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Full name is required")
      .max(
        FULL_NAME_MAX_LENGTH,
        `Full name must be ${FULL_NAME_MAX_LENGTH} characters or fewer`,
      ),
    email: emailField,
    password: passwordField,
    confirmPassword: confirmPasswordField,
  })
  .superRefine((data, ctx) => {
    if (
      data.password.length > 0 &&
      data.confirmPassword.length > 0 &&
      data.password !== data.confirmPassword
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;

export const PASSWORD_REQUIREMENT_DEFINITIONS = [
  {
    id: "min-length",
    label: `At least ${PASSWORD_MIN_LENGTH} characters`,
  },
  {
    id: "max-length",
    label: `No more than ${PASSWORD_MAX_LENGTH} characters`,
  },
] as const;

export type PasswordRequirementId =
  (typeof PASSWORD_REQUIREMENT_DEFINITIONS)[number]["id"];

export type PasswordRequirement = {
  id: PasswordRequirementId;
  label: string;
  met: boolean;
};

export function getPasswordRequirements(
  password: string,
): PasswordRequirement[] {
  return PASSWORD_REQUIREMENT_DEFINITIONS.map((requirement) => ({
    ...requirement,
    met:
      requirement.id === "min-length"
        ? password.length >= PASSWORD_MIN_LENGTH
        : password.length > 0 && password.length <= PASSWORD_MAX_LENGTH,
  }));
}
