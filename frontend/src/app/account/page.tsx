import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/components/auth/LogoutButton";
import { ProtectedPageShell } from "@/components/auth/ProtectedPageShell";
import { SessionStatus } from "@/components/auth/SessionStatus";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Your account — FreshCart AI",
  description: "Verify your FreshCart AI account session.",
};

export default function AccountPage() {
  return (
    <ProtectedPageShell>
      <Suspense
        fallback={
          <LoadingState
            label="Checking your session…"
            description="Verifying your secure session with FreshCart AI."
          />
        }
      >
        <AccountContent />
      </Suspense>
    </ProtectedPageShell>
  );
}

async function AccountContent() {
  const auth = await getServerSession();

  if (auth.status === "unauthenticated") {
    redirect("/login");
  }

  if (auth.status === "error") {
    return (
      <ErrorState
        title="We couldn't verify your session"
        description="Please try again in a moment."
        action={
          <Button asChild variant="outline">
            <Link href="/account">Try again</Link>
          </Button>
        }
      />
    );
  }

  const { user } = auth;

  return (
    <>
      <div className="space-y-2">
        <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
          Account
        </p>
        <h1 className="text-h2">Welcome, {user.name}</h1>
        <p className="text-body text-muted-foreground">
          Your session was verified on the server with the FreshCart AI API.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-h4">
            {user.name}
            <Badge variant={user.role === "admin" ? "success" : "secondary"}>
              {user.role}
            </Badge>
          </CardTitle>
          <CardDescription>{user.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-body-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Email verified</dt>
              <dd className="font-medium">
                {user.emailVerified ? "Yes" : "No"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="font-mono text-caption break-all">{user.id}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <SessionStatus />

      <div className="flex flex-wrap gap-3">
        {user.role === "admin" ? (
          <Button asChild variant="outline">
            <Link href="/admin">Admin verification</Link>
          </Button>
        ) : null}
        <LogoutButton />
      </div>
    </>
  );
}
