import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export type LoadingStateProps = {
  label?: string;
  description?: string;
  className?: string;
};

export function LoadingState({
  label = "Loading",
  description,
  className,
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-slot="loading-state"
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card px-6 py-12 text-center",
        className,
      )}
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-6 animate-spin text-primary motion-reduce:animate-none"
      />
      <div className="space-y-1">
        <p className="text-label">{label}</p>
        {description ? (
          <p className="text-body-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </div>
  );
}
