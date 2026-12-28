import { Check, Circle } from "lucide-react";

import type { PasswordRequirement } from "@/lib/validation/auth";
import { cn } from "@/lib/utils";

export type PasswordRequirementsProps = {
  id?: string;
  requirements: readonly PasswordRequirement[];
  className?: string;
};

export function PasswordRequirements({
  id,
  requirements,
  className,
}: PasswordRequirementsProps) {
  const metCount = requirements.filter((requirement) => requirement.met).length;

  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-caption font-medium text-muted-foreground">
        Password requirements
      </p>
      <ul id={id} className="grid gap-1.5">
        {requirements.map((requirement) => (
          <li
            key={requirement.id}
            data-met={requirement.met}
            className={cn(
              "flex items-start gap-2",
              requirement.met ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {requirement.met ? (
              <Check
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-success"
              />
            ) : (
              <Circle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            )}
            <span className="text-body-sm">
              {requirement.label}
              <span className="sr-only">
                {requirement.met ? " — met" : " — not met"}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {metCount} of {requirements.length} password requirements met.
      </p>
    </div>
  );
}
