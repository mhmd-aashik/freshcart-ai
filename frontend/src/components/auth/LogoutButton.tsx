"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/auth-client";
import { AuthFormError, mapAuthError } from "@/lib/auth/errors";
import { cn } from "@/lib/utils";

import { AuthFormMessage } from "./AuthFormMessage";

const POST_LOGOUT_PATH = "/login";

export type LogoutButtonProps = {
  className?: string;
};

export function LogoutButton({ className }: LogoutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogout = async (): Promise<void> => {
    if (isPending) {
      return;
    }
    setIsPending(true);
    setErrorMessage(null);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        throw new AuthFormError(mapAuthError(error, "logout"));
      }
      router.replace(POST_LOGOUT_PATH);
      router.refresh();
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof AuthFormError
          ? error.message
          : mapAuthError(error, "logout"),
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className={cn("space-y-3", className)}>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          void handleLogout();
        }}
        disabled={isPending}
        aria-busy={isPending}
      >
        {isPending ? (
          <LoaderCircle
            aria-hidden="true"
            className="animate-spin motion-reduce:animate-none"
          />
        ) : (
          <LogOut aria-hidden="true" />
        )}
        {isPending ? "Signing out…" : "Sign out"}
      </Button>

      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className={errorMessage ? undefined : "sr-only"}
      >
        {errorMessage ? (
          <AuthFormMessage tone="error">{errorMessage}</AuthFormMessage>
        ) : null}
      </div>
    </div>
  );
}
