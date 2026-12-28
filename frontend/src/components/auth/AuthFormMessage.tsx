import type { ReactNode } from "react";
import { AlertCircle, Info } from "lucide-react";

import { cn } from "@/lib/utils";

export type AuthFormMessageTone = "info" | "error";

export type AuthFormMessageProps = {
  tone: AuthFormMessageTone;
  children: ReactNode;
  className?: string;
};

export function AuthFormMessage({
  tone,
  children,
  className,
}: AuthFormMessageProps) {
  const isError = tone === "error";
  const Icon = isError ? AlertCircle : Info;

  return (
    <div
      data-slot="auth-form-message"
      data-tone={tone}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3 text-foreground",
        isError
          ? "border-destructive/30 bg-destructive/5"
          : "border-information/30 bg-information/5",
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn(
          "mt-0.5 size-4 shrink-0",
          isError ? "text-destructive" : "text-information",
        )}
      />
      <p className="text-body-sm text-pretty">{children}</p>
    </div>
  );
}
