"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleCheck, Plus } from "lucide-react";

import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useAdminCategories,
  useParentCategoryOptions,
} from "@/hooks/categories/use-category-queries";
import {
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/hooks/categories/use-category-mutations";
import { isApiError } from "@/lib/api/errors";
import { getCategoryErrorMessage } from "@/lib/categories/category-errors";
import { toCategoryListQuery } from "@/lib/categories/category-query";
import {
  DEFAULT_CATEGORY_FILTERS,
  DEFAULT_CATEGORY_PAGINATION,
  DEFAULT_CATEGORY_SORTING,
} from "@/lib/categories/category-table";
import {
  toCreateCategoryInput,
  toUpdateCategoryInput,
} from "@/lib/validation/categories";
import type {
  Category,
  CategoryFormMode,
  CategoryFormValues,
  CategoryPaginationState,
  CategoryResponse,
  CategorySortingState,
  CategoryTableFilters,
} from "@/types/categories";

import { CategoryDataTable } from "./CategoryDataTable";
import { CategoryDeleteDialog } from "./CategoryDeleteDialog";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { CategorySummaryCards } from "./CategorySummaryCards";
import { CategoryToolbar } from "./CategoryToolbar";

const SEARCH_DEBOUNCE_MS = 300;
const EMPTY_CATEGORIES: CategoryResponse[] = [];

export type CategoryManagementProps = {
  adminUserId?: string;
  /**
   * Legacy Phase 08B mock-test prop retained for compilation compatibility.
   * The connected implementation ignores it and always uses the API.
   */
  initialCategories?: Category[];
};

type CategoryFormDialogState =
  | { mode: "create"; category: null }
  | { mode: "edit"; category: CategoryResponse };

export function CategoryManagement({
  adminUserId = "",
}: CategoryManagementProps) {
  const isAdminQueryEnabled = adminUserId.trim().length > 0;
  const [filters, setFilters] = useState<CategoryTableFilters>({
    ...DEFAULT_CATEGORY_FILTERS,
  });
  const [sorting, setSorting] = useState<CategorySortingState>({
    ...DEFAULT_CATEGORY_SORTING,
  });
  const [pagination, setPagination] = useState<CategoryPaginationState>({
    ...DEFAULT_CATEGORY_PAGINATION,
  });
  const [formDialog, setFormDialog] = useState<CategoryFormDialogState | null>(
    null,
  );
  const [deleteCategory, setDeleteCategory] = useState<CategoryResponse | null>(
    null,
  );
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const debouncedSearch = useDebouncedValue(filters.search, SEARCH_DEBOUNCE_MS);
  const listQuery = useMemo(
    () =>
      toCategoryListQuery({
        filters,
        sorting,
        pagination,
        debouncedSearch,
      }),
    [debouncedSearch, filters, pagination, sorting],
  );

  const categoriesQuery = useAdminCategories(listQuery, {
    enabled: isAdminQueryEnabled,
  });
  const parentOptionsQuery = useParentCategoryOptions({
    enabled: isAdminQueryEnabled,
  });
  const createCategoryMutation = useCreateCategory();
  const updateCategoryMutation = useUpdateCategory();
  const deleteCategoryMutation = useDeleteCategory();

  const data = categoriesQuery.data;
  const categories = data?.items ?? EMPTY_CATEGORIES;
  const parentOptions = parentOptionsQuery.data ?? EMPTY_CATEGORIES;
  const parentNameMap = useMemo(() => {
    const names = new Map<string, string>();

    for (const option of parentOptions) {
      names.set(option.id, option.name);
    }

    for (const category of categories) {
      names.set(category.id, category.name);
    }

    return names;
  }, [categories, parentOptions]);

  const hasActiveFilters =
    filters.search.trim().length > 0 || filters.parentId !== "all";
  const totalCount = data?.pagination.total ?? 0;
  const pageCount = data?.pagination.totalPages ?? 0;
  const serverPage = data?.pagination.page ?? pagination.pageIndex + 1;
  const serverLimit = data?.pagination.limit ?? pagination.pageSize;
  const startIndex =
    totalCount === 0
      ? 0
      : Math.min((serverPage - 1) * serverLimit + 1, totalCount);
  const endIndex =
    totalCount === 0 ? 0 : Math.min(serverPage * serverLimit, totalCount);

  const isUnauthorizedError =
    isApiError(categoriesQuery.error) && categoriesQuery.error.status === 401;
  const queryErrorMessage = categoriesQuery.error
    ? getCategoryErrorMessage(categoriesQuery.error, "list")
    : null;
  const deleteErrorMessage = deleteCategoryMutation.error
    ? getCategoryErrorMessage(deleteCategoryMutation.error, "delete")
    : null;

  const handleFiltersChange = (nextFilters: CategoryTableFilters): void => {
    setFilters(nextFilters);
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
  };

  const handleClearFilters = (): void => {
    setFilters({ ...DEFAULT_CATEGORY_FILTERS });
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
  };

  const handleSortingChange = (nextSorting: CategorySortingState): void => {
    setSorting(nextSorting);
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
  };

  const handlePaginationChange = (
    nextPagination: CategoryPaginationState,
  ): void => {
    setPagination((previous) =>
      nextPagination.pageSize !== previous.pageSize
        ? { ...nextPagination, pageIndex: 0 }
        : nextPagination,
    );
  };

  const handleOpenCreate = (): void => {
    createCategoryMutation.reset();
    updateCategoryMutation.reset();
    setAnnouncement(null);
    setFormDialog({ mode: "create", category: null });
  };

  const handleEdit = (category: CategoryResponse): void => {
    createCategoryMutation.reset();
    updateCategoryMutation.reset();
    setAnnouncement(null);
    setFormDialog({ mode: "edit", category });
  };

  const handleDelete = (category: CategoryResponse): void => {
    deleteCategoryMutation.reset();
    setAnnouncement(null);
    setDeleteCategory(category);
  };

  const handleFormSubmit = async (
    values: CategoryFormValues,
  ): Promise<void> => {
    if (!formDialog) {
      return;
    }

    if (formDialog.mode === "edit") {
      const input = toUpdateCategoryInput(values);
      await updateCategoryMutation.mutateAsync({
        id: formDialog.category.id,
        input,
      });
      setAnnouncement(`“${values.name.trim()}” was updated.`);
    } else {
      const input = toCreateCategoryInput(values);
      const created = await createCategoryMutation.mutateAsync(input);
      setAnnouncement(`“${created.name}” was created.`);
    }

    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    setFormDialog(null);
  };

  const handleConfirmDelete = (): void => {
    if (!deleteCategory) {
      return;
    }

    const target = deleteCategory;

    deleteCategoryMutation.mutate(target.id, {
      onSuccess: () => {
        setAnnouncement(`“${target.name}” was deleted.`);
        setDeleteCategory(null);
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
      },
    });
  };

  const formMode: CategoryFormMode = formDialog?.mode ?? "create";
  const isFormMutationPending =
    createCategoryMutation.isPending || updateCategoryMutation.isPending;
  const isInitialLoading = categoriesQuery.isPending && !data;
  const hasInitialError = categoriesQuery.isError && !data;

  return (
    <section className="space-y-8" aria-labelledby="categories-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <p className="text-caption font-semibold tracking-[0.14em] text-primary uppercase">
            Admin
          </p>
          <h1 id="categories-heading" className="text-h2">
            Categories
          </h1>
          <p className="max-w-2xl text-body text-muted-foreground">
            Organize products with clear categories, parent groups, and display
            order.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenCreate}
          disabled={!isAdminQueryEnabled}
          className="sm:self-end"
        >
          <Plus aria-hidden="true" />
          Add category
        </Button>
      </div>

      {announcement ? (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-body-sm text-foreground shadow-xs"
        >
          <CircleCheck
            aria-hidden="true"
            className="size-4 shrink-0 text-success"
          />
          {announcement}
        </p>
      ) : null}

      {!isAdminQueryEnabled ? (
        <ErrorState
          title="Administrator access required"
          description="Verify administrator access before loading categories."
        />
      ) : isInitialLoading ? (
        <LoadingState
          label="Loading categories…"
          description="Fetching categories from FreshCart AI."
        />
      ) : hasInitialError ? (
        <ErrorState
          title={
            isUnauthorizedError
              ? "Your session has expired"
              : "We couldn't load categories"
          }
          description={queryErrorMessage ?? "Please try again."}
          action={
            isUnauthorizedError ? (
              <Button asChild variant="outline">
                <Link href="/login">Sign in again</Link>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void categoriesQuery.refetch();
                }}
              >
                Try again
              </Button>
            )
          }
        />
      ) : (
        <>
          <CategorySummaryCards
            total={data?.pagination.total ?? null}
            active={null}
            inactive={null}
            totalLabel={
              hasActiveFilters ? "Matching categories" : "Total categories"
            }
          />

          <div className="space-y-4">
            {categoriesQuery.isError ? (
              <div
                role="alert"
                className="flex flex-col gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-body-sm text-foreground sm:flex-row sm:items-center sm:justify-between"
              >
                <span>
                  {queryErrorMessage ??
                    "We couldn't refresh categories. Showing the last loaded results."}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    void categoriesQuery.refetch();
                  }}
                  disabled={categoriesQuery.isFetching}
                >
                  Try again
                </Button>
              </div>
            ) : null}

            <CategoryToolbar
              filters={filters}
              parentOptions={parentOptions}
              parentOptionsLoading={parentOptionsQuery.isPending}
              hasActiveFilters={hasActiveFilters}
              onFiltersChange={handleFiltersChange}
              onClearFilters={handleClearFilters}
            />

            <CategoryDataTable
              rows={categories}
              totalCount={totalCount}
              pageCount={pageCount}
              pagination={pagination}
              sorting={sorting}
              startIndex={startIndex}
              endIndex={endIndex}
              hasActiveFilters={hasActiveFilters}
              parentNameMap={parentNameMap}
              isFetching={categoriesQuery.isFetching}
              onSortingChange={handleSortingChange}
              onPaginationChange={handlePaginationChange}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onAdd={handleOpenCreate}
              onClearFilters={handleClearFilters}
            />
          </div>
        </>
      )}

      <CategoryFormDialog
        open={formDialog !== null}
        mode={formMode}
        category={formDialog?.category ?? null}
        parentOptions={parentOptions}
        parentOptionsLoading={parentOptionsQuery.isPending}
        parentOptionsError={parentOptionsQuery.isError}
        onOpenChange={(open) => {
          if (!open && !isFormMutationPending) {
            setFormDialog(null);
          }
        }}
        onSubmit={handleFormSubmit}
      />

      <CategoryDeleteDialog
        category={deleteCategory}
        isPending={deleteCategoryMutation.isPending}
        errorMessage={deleteErrorMessage}
        onCancel={() => {
          if (!deleteCategoryMutation.isPending) {
            setDeleteCategory(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
