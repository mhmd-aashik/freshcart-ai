"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";

import { authClient } from "@/lib/auth/auth-client";
import { AuthFormError, mapAuthError } from "@/lib/auth/errors";
import { AUTH_SESSION_VERIFICATION_ERROR } from "@/lib/auth/messages";
import type { RegisterFormValues } from "@/lib/validation/auth";

import { RegisterForm } from "./RegisterForm";

const POST_REGISTER_PATH = "/account";

export function RegisterFormContainer() {
  const router = useRouter();
  const submittingRef = useRef(false);

  const handleSubmit = async (values: RegisterFormValues): Promise<void> => {
    if (submittingRef.current) {
      return;
    }
    submittingRef.current = true;

    try {
      // confirmPassword and role are intentionally never sent to the backend.
      const { error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      if (error) {
        throw new AuthFormError(mapAuthError(error, "register"));
      }

      const session = await authClient.getSession();
      if (session.error) {
        throw new AuthFormError(mapAuthError(session.error, "register"));
      }
      if (!session.data?.user) {
        throw new AuthFormError(AUTH_SESSION_VERIFICATION_ERROR);
      }

      router.replace(POST_REGISTER_PATH);
      router.refresh();
    } catch (error: unknown) {
      if (error instanceof AuthFormError) {
        throw error;
      }
      throw new AuthFormError(mapAuthError(error, "register"));
    } finally {
      submittingRef.current = false;
    }
  };

  return <RegisterForm onSubmit={handleSubmit} />;
}
