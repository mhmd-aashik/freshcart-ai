import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { LogoutButton } from "@/components/auth/LogoutButton";
import { ProtectedPageShell } from "@/components/auth/ProtectedPageShell";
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
import { getServerAdminAccess } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Admin verification — FreshCart AI",
  description: "Verify administrator access for FreshCart AI.",
};

export default function AdminPage() {
  return (
    <ProtectedPageShell>
      <Suspense
        fallback={
          <LoadingState
            label="Checking administrator access…"
            description="Verifying your permissions with FreshCart AI."
          />
        }
      >
        <AdminContent />
      </Suspense>
    </ProtectedPageShell>
  );
}

async function AdminContent() {
  const access = await getServerAdminAccess();

  if (access.status === "unauthenticated") {
    redirect("/login");
  }

  if (access.status === "forbidden") {
    return (
      <ErrorState
        title="Access denied"
        description="Administrator access is required to view this page."
        action={
          <Button asChild variant="outline">
            <Link href="/account">Back to your account</Link>
          </Button>
        }
      />
    );
  }

  if (access.status === "error") {
    return (
      <ErrorState
        title="We couldn't verify administrator access"
        description="Please try again in a moment."
        action={
          <Button asChild variant="outline">
            <Link href="/admin">Try again</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-2">
        <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
          Admin
        </p>
        <h1 className="text-h2">Administrator access verified</h1>
        <p className="text-body text-muted-foreground">
          The FreshCart AI API confirmed that this session has the admin role.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-h4">
            <ShieldCheck aria-hidden="true" className="size-5 text-success" />
            Verified administrator
            <Badge variant="success">{access.role}</Badge>
          </CardTitle>
          <CardDescription>
            Authorized by the backend admin guard.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-3 text-body-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">User ID</dt>
              <dd className="font-mono text-caption break-all">
                {access.userId}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium">{access.role}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/account">Back to your account</Link>
        </Button>
        <LogoutButton />
      </div>
    </>
  );
}
