import type { ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export type AuthTextFieldProps = Omit<ComponentProps<"input">, "type"> & {
  id: string;
  label: string;
  type?: ComponentProps<"input">["type"];
  error?: string;
  icon?: LucideIcon;
};

export function AuthTextField({
  id,
  label,
  type = "text",
  error,
  icon: Icon,
  className,
  ...props
}: AuthTextFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        {Icon ? (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        ) : null}
        <Input
          id={id}
          type={type}
          className={cn(
            Icon && "pl-9",
            "aria-invalid:focus-visible:ring-ring dark:aria-invalid:focus-visible:ring-ring",
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          {...props}
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-body-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
