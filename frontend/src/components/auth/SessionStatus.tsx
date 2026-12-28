"use client";

import { LoaderCircle, ShieldCheck } from "lucide-react";

import { authClient } from "@/lib/auth/auth-client";
import { isUserRole } from "@/lib/auth/user";
import { cn } from "@/lib/utils";

export type SessionStatusProps = {
  className?: string;
};

export function SessionStatus({ className }: SessionStatusProps) {
  const { data, isPending, error } = authClient.useSession();

  if (isPending) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-body-sm text-muted-foreground",
          className,
        )}
      >
        <LoaderCircle
          aria-hidden="true"
          className="size-4 animate-spin text-primary motion-reduce:animate-none"
        />
        Checking your session…
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className={cn(
          "rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-body-sm text-foreground",
          className,
        )}
      >
        We couldn&apos;t verify your session right now.
      </div>
    );
  }

  if (!data?.user) {
    return (
      <div
        role="status"
        className={cn(
          "rounded-lg border border-border bg-card px-4 py-3 text-body-sm text-muted-foreground",
          className,
        )}
      >
        No active session.
      </div>
    );
  }

  const role = isUserRole(data.user.role) ? data.user.role : "customer";

  return (
    <div
      role="status"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-body-sm text-foreground",
        className,
      )}
    >
      <ShieldCheck
        aria-hidden="true"
        className="size-4 shrink-0 text-success"
      />
      <span>
        Client session active for{" "}
        <span className="font-medium">{data.user.email}</span> ({role}).
      </span>
    </div>
  );
}
