"use client";

import { type ChangeEvent, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Mail, User } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AuthFormError } from "@/lib/auth/errors";
import {
  AUTH_INTEGRATION_PENDING_MESSAGE,
  AUTH_SUBMISSION_ERROR_MESSAGE,
} from "@/lib/auth/messages";
import {
  getPasswordRequirements,
  registerSchema,
  type RegisterFormValues,
} from "@/lib/validation/auth";

import { AuthFormMessage } from "./AuthFormMessage";
import { AuthTextField } from "./AuthTextField";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";
import type { RegisterSubmitHandler } from "@/types/auth";

export type RegisterFormProps = {
  onSubmit?: RegisterSubmitHandler;
};

type FormFeedback = {
  tone: "info" | "error";
  message: string;
};

export function RegisterForm({ onSubmit }: RegisterFormProps) {
  const [feedback, setFeedback] = useState<FormFeedback | null>(null);
  const {
    register,
    control,
    getValues,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const passwordRegistration = register("password");
  const passwordValue = useWatch({ control, name: "password" }) ?? "";
  const requirements = getPasswordRequirements(passwordValue);

  const handleValidSubmit = async (
    values: RegisterFormValues,
  ): Promise<void> => {
    setFeedback(null);
    try {
      if (onSubmit) {
        await onSubmit(values);
        return;
      }
      setFeedback({ tone: "info", message: AUTH_INTEGRATION_PENDING_MESSAGE });
    } catch (error: unknown) {
      setFeedback({
        tone: "error",
        message:
          error instanceof AuthFormError
            ? error.message
            : AUTH_SUBMISSION_ERROR_MESSAGE,
      });
    }
  };

  const handleInvalidSubmit = (): void => {
    setFeedback(null);
  };

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>): void => {
    passwordRegistration.onChange(event);
    if (getValues("confirmPassword").length > 0) {
      void trigger("confirmPassword");
    }
  };

  return (
    <div>
      <div className="space-y-2.5">
        <h1 className="text-h2">Create your account</h1>
        <p className="text-body text-muted-foreground">
          Start building smarter grocery lists and enjoying fresh, thoughtful
          shopping.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        className="mt-8"
      >
        <div className="space-y-5">
          <AuthTextField
            id="register-name"
            label="Full name"
            type="text"
            icon={User}
            placeholder="Your full name"
            autoComplete="name"
            error={errors.name?.message}
            disabled={isSubmitting}
            {...register("name")}
          />

          <AuthTextField
            id="register-email"
            label="Email address"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            inputMode="email"
            error={errors.email?.message}
            disabled={isSubmitting}
            {...register("email")}
          />

          <div className="space-y-3">
            <PasswordInput
              id="register-password"
              label="Password"
              placeholder="Create a password"
              autoComplete="new-password"
              describedBy="register-password-requirements"
              error={errors.password?.message}
              disabled={isSubmitting}
              {...passwordRegistration}
              onChange={handlePasswordChange}
            />
            <PasswordRequirements
              id="register-password-requirements"
              requirements={requirements}
            />
          </div>

          <PasswordInput
            id="register-confirm-password"
            label="Confirm password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            disabled={isSubmitting}
            {...register("confirmPassword")}
          />

          {feedback ? (
            <AuthFormMessage tone={feedback.tone}>
              {feedback.message}
            </AuthFormMessage>
          ) : null}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting ? (
              <LoaderCircle
                aria-hidden="true"
                className="animate-spin motion-reduce:animate-none"
              />
            ) : null}
            {isSubmitting ? "Creating account…" : "Create account"}
          </Button>
        </div>

        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {feedback?.tone === "info" ? feedback.message : ""}
        </div>
        <div
          role="alert"
          aria-live="assertive"
          aria-atomic="true"
          className="sr-only"
        >
          {feedback?.tone === "error" ? feedback.message : ""}
        </div>
      </form>

      <Separator className="my-6" />

      <p className="text-center text-body-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
