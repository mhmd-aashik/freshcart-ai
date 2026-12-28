"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Category } from "@/types/categories";

export type CategoryDeleteDialogProps = {
  category: Category | null;
  activeChildCount: number;
  onCancel: () => void;
  onConfirm: () => void;
};

export function CategoryDeleteDialog({
  category,
  activeChildCount,
  onCancel,
  onConfirm,
}: CategoryDeleteDialogProps) {
  if (!category) {
    return null;
  }

  const isBlocked = activeChildCount > 0;

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onCancel();
        }
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{category.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            This soft-deletes the category and removes it from the admin list
            and storefront. Its slug remains reserved.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {isBlocked ? (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-body-sm text-foreground"
          >
            This category still has {activeChildCount} active{" "}
            {activeChildCount === 1 ? "subcategory" : "subcategories"}.
            Deactivate or delete them before deleting this category.
          </p>
        ) : null}

        <AlertDialogFooter>
          {isBlocked ? (
            <AlertDialogCancel>Close</AlertDialogCancel>
          ) : (
            <>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onConfirm}>
                Delete category
              </AlertDialogAction>
            </>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
