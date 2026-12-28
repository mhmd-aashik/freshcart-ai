"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle, Mail } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AuthFormError } from "@/lib/auth/errors";
import {
  AUTH_INTEGRATION_PENDING_MESSAGE,
  AUTH_SUBMISSION_ERROR_MESSAGE,
} from "@/lib/auth/messages";
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth";

import { AuthFormMessage } from "./AuthFormMessage";
import { AuthTextField } from "./AuthTextField";
import { PasswordInput } from "./PasswordInput";
import type { LoginSubmitHandler } from "@/types/auth";

export type LoginFormProps = {
  onSubmit?: LoginSubmitHandler;
};

type FormFeedback = {
  tone: "info" | "error";
  message: string;
};

export function LoginForm({ onSubmit }: LoginFormProps) {
  const [feedback, setFeedback] = useState<FormFeedback | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  const handleValidSubmit = async (values: LoginFormValues): Promise<void> => {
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

  return (
    <div>
      <div className="space-y-2.5">
        <h1 className="text-h2">Welcome back</h1>
        <p className="text-body text-muted-foreground">
          Sign in to your FreshCart AI account to keep shopping smarter.
        </p>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        className="mt-8"
      >
        <div className="space-y-5">
          <AuthTextField
            id="login-email"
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

          <PasswordInput
            id="login-password"
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password?.message}
            disabled={isSubmitting}
            {...register("password")}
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
            {isSubmitting ? "Signing in…" : "Sign in"}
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
        New to FreshCart AI?{" "}
        <Link
          href="/register"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
