"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth/auth-client";
import { AuthFormError, mapAuthError } from "@/lib/auth/errors";
import { AUTH_SESSION_VERIFICATION_ERROR } from "@/lib/auth/messages";
import type { LoginFormValues } from "@/lib/validation/auth";

import { LoginForm } from "./LoginForm";

const POST_LOGIN_PATH = "/account";

export function LoginFormContainer() {
  const router = useRouter();
  const submittingRef = useRef(false);

  const handleSubmit = async (values: LoginFormValues): Promise<void> => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;

    try {
      const { error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });
      if (error) {
        throw new AuthFormError(mapAuthError(error, "login"));
      }

      const session = await authClient.getSession();
      if (session.error) {
        throw new AuthFormError(mapAuthError(session.error, "login"));
      }
      if (!session.data?.user) {
        throw new AuthFormError(AUTH_SESSION_VERIFICATION_ERROR);
      }

      // Always navigate to the fixed internal destination (no open redirects).
      router.replace(POST_LOGIN_PATH);
      router.refresh();
    } catch (error: unknown) {
      if (error instanceof AuthFormError) {
        throw error;
      }
      throw new AuthFormError(mapAuthError(error, "login"));
    } finally {
      submittingRef.current = false;
    }
  };

  return <LoginForm onSubmit={handleSubmit} />;
}
