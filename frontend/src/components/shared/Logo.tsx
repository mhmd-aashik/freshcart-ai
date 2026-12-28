import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

const SIZE_STYLES = {
  sm: { mark: "size-7 rounded-lg", icon: "size-4", text: "text-base" },
  md: { mark: "size-9 rounded-xl", icon: "size-5", text: "text-lg" },
  lg: { mark: "size-11 rounded-xl", icon: "size-6", text: "text-xl" },
} as const;

type LogoSize = keyof typeof SIZE_STYLES;

export type LogoProps = {
  size?: LogoSize;
  showWordmark?: boolean;
  className?: string;
};

export function Logo({
  size = "md",
  showWordmark = true,
  className,
}: LogoProps) {
  const styles = SIZE_STYLES[size];

  return (
    <span
      data-slot="logo"
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-primary text-primary-foreground shadow-xs",
          styles.mark,
        )}
      >
        <Leaf className={styles.icon} strokeWidth={2.25} />
      </span>
      {showWordmark ? (
        <span className={cn("leading-none", styles.text)}>
          FreshCart <span className="text-primary">AI</span>
        </span>
      ) : (
        <span className="sr-only">FreshCart AI</span>
      )}
    </span>
  );
}
