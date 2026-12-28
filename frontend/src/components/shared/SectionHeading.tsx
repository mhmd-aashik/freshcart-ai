import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

const HEADING_TAGS = {
  1: "h1",
  2: "h2",
  3: "h3",
  4: "h4",
} as const;

const LEVEL_STYLES = {
  1: "text-display",
  2: "text-h2",
  3: "text-h3",
  4: "text-h4",
} as const;

type HeadingLevel = keyof typeof HEADING_TAGS;

export type SectionHeadingProps = {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  level?: HeadingLevel;
  align?: "left" | "center";
  actions?: ReactNode;
  className?: string;
};

export function SectionHeading({
  id,
  title,
  description,
  eyebrow,
  level = 2,
  align = "left",
  actions,
  className,
}: SectionHeadingProps) {
  const Heading = HEADING_TAGS[level];
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        isCentered && "items-center text-center",
        className,
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-2",
          isCentered ? "max-w-2xl items-center" : "max-w-3xl",
        )}
      >
        {eyebrow ? (
          <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
            {eyebrow}
          </p>
        ) : null}
        <Heading id={id} className={cn("text-balance", LEVEL_STYLES[level])}>
          {title}
        </Heading>
        {description ? (
          <p className="text-body text-muted-foreground text-pretty">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  );
}
