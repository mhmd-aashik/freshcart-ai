"use client";

import { useState } from "react";
import Image from "next/image";
import { Leaf } from "lucide-react";

import { cn } from "@/lib/utils";

export type CategoryImageProps = {
  src: string | null;
  name: string;
  className?: string;
};

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) {
    return "";
  }

  if (words.length === 1) {
    return (words[0] ?? "").slice(0, 2).toUpperCase();
  }

  return words
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function CategoryImage({ src, name, className }: CategoryImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initials = getInitials(name);
  const showImage = src !== null && failedSrc !== src;

  return (
    <span
      className={cn(
        "relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-caption font-semibold text-muted-foreground",
        className,
      )}
    >
      {showImage ? (
        <Image
          src={src}
          alt=""
          width={40}
          height={40}
          unoptimized
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : initials ? (
        <span aria-hidden="true">{initials}</span>
      ) : (
        <Leaf aria-hidden="true" className="size-4" />
      )}
    </span>
  );
}
