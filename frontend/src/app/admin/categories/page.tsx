import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { CategoryManagement } from "@/components/admin/categories/CategoryManagement";
import { ProtectedPageShell } from "@/components/auth/ProtectedPageShell";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Button } from "@/components/ui/button";
import { getServerAdminAccess } from "@/lib/auth/server";
import { MOCK_CATEGORIES } from "@/lib/categories/mock-categories";

export const metadata: Metadata = {
  title: "Categories — FreshCart AI",
  description: "Manage product categories for FreshCart AI.",
};

export default function AdminCategoriesPage() {
  return (
    <ProtectedPageShell contentWidth="wide">
      <Suspense
        fallback={
          <LoadingState
            label="Loading categories…"
            description="Preparing the category management workspace."
          />
        }
      >
        <CategoriesContent />
      </Suspense>
    </ProtectedPageShell>
  );
}

async function CategoriesContent() {
  const access = await getServerAdminAccess();

  if (access.status === "unauthenticated") {
    redirect("/login");
  }

  if (access.status === "forbidden") {
    return (
      <ErrorState
        title="Access denied"
        description="Administrator access is required to manage categories."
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
            <Link href="/admin/categories">Try again</Link>
          </Button>
        }
      />
    );
  }

  return <CategoryManagement initialCategories={MOCK_CATEGORIES} />;
}
