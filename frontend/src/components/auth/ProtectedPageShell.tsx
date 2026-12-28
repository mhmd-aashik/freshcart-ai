import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";

export type ProtectedPageShellProps = {
  children: ReactNode;
  contentWidth?: "narrow" | "wide";
};

export function ProtectedPageShell({
  children,
  contentWidth = "narrow",
}: ProtectedPageShellProps) {
  const isWide = contentWidth === "wide";

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border">
        <Container
          size={isWide ? "content" : "narrow"}
          className="flex h-16 items-center justify-between gap-3"
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg"
            aria-label="FreshCart AI home"
          >
            <Logo size="sm" />
          </Link>

          <div className="flex items-center gap-1.5">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft aria-hidden="true" />
                <span className="sm:hidden">Store</span>
                <span className="hidden sm:inline">Back to store</span>
              </Link>
            </Button>
            <ThemeToggle />
          </div>
        </Container>
      </header>

      <main
        className={
          isWide
            ? "flex flex-1 py-8 sm:py-10"
            : "flex flex-1 justify-center py-10 sm:py-16"
        }
      >
        <Container size={isWide ? "content" : "narrow"}>
          <div
            className={
              isWide ? "w-full space-y-8" : "mx-auto w-full max-w-xl space-y-6"
            }
          >
            {children}
          </div>
        </Container>
      </main>
    </div>
  );
}
