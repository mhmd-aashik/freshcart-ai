import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/button";

import { AuthShowcasePanel } from "./AuthShowcasePanel";

export type AuthLayoutProps = {
  children: ReactNode;
};

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-svh flex-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <AuthShowcasePanel />

      <div className="flex min-h-svh flex-col bg-background">
        <header className="border-b border-border">
          <Container
            size="narrow"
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
                <Link href="/" aria-label="Back to storefront">
                  <ArrowLeft aria-hidden="true" />
                  <span className="sm:hidden">Store</span>
                  <span className="hidden sm:inline">Back to store</span>
                </Link>
              </Button>
              <ThemeToggle />
            </div>
          </Container>
        </header>

        <main className="flex flex-1 items-center justify-center py-10">
          <Container size="narrow" className="flex justify-center">
            <div className="w-full max-w-md">{children}</div>
          </Container>
        </main>

        <footer className="px-4 pb-6 text-center text-caption text-muted-foreground">
          FreshCart AI — thoughtful groceries, delivered.
        </footer>
      </div>
    </div>
  );
}
