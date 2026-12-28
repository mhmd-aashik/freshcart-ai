import { cn } from "@/lib/utils";
import type { ComponentProps } from "react";

const SIZE_CLASSES = {
  content: "max-w-content",
  narrow: "max-w-narrow",
  full: "max-w-none",
} as const;

type ContainerSize = keyof typeof SIZE_CLASSES;

export type ContainerProps = ComponentProps<"div"> & {
  size?: ContainerSize;
};

export function Container({
  className,
  size = "content",
  ...props
}: ContainerProps) {
  return (
    <div
      data-slot="container"
      className={cn(
        "mx-auto w-full px-4 sm:px-6 lg:px-8",
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
