"use client";

import { useCallback, useMemo, useState } from "react";
import { CircleCheck, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { normalizeCategorySlug } from "@/lib/categories/category-slug";
import {
  DEFAULT_CATEGORY_FILTERS,
  DEFAULT_CATEGORY_PAGINATION,
  DEFAULT_CATEGORY_SORTING,
  filterCategories,
  getActiveChildren,
  getCategoryNameMap,
  getCategorySummary,
  getParentFilterOptions,
  paginateCategories,
  sortCategories,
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
  CategorySortingState,
  CategoryTableFilters,
} from "@/types/categories";

import { CategoryDataTable } from "./CategoryDataTable";
import { CategoryDeleteDialog } from "./CategoryDeleteDialog";
import { CategoryFormDialog } from "./CategoryFormDialog";
import { CategorySummaryCards } from "./CategorySummaryCards";
import { CategoryToolbar } from "./CategoryToolbar";

export type CategoryManagementProps = {
  initialCategories: Category[];
};

type CategoryFormDialogState =
  { mode: "create"; category: null } | { mode: "edit"; category: Category };

export function CategoryManagement({
  initialCategories,
}: CategoryManagementProps) {
  const [categories, setCategories] = useState<Category[]>(() =>
    initialCategories.map((category) => ({ ...category })),
  );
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
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  const summary = useMemo(() => getCategorySummary(categories), [categories]);
  const parentFilterOptions = useMemo(
    () => getParentFilterOptions(categories),
    [categories],
  );
  const parentNameMap = useMemo(
    () => getCategoryNameMap(categories),
    [categories],
  );
  const hasActiveFilters =
    filters.search.trim().length > 0 ||
    filters.status !== "all" ||
    filters.parentId !== "all";

  const filteredCategories = useMemo(
    () => filterCategories(categories, filters),
    [categories, filters],
  );
  const sortedCategories = useMemo(
    () => sortCategories(filteredCategories, sorting),
    [filteredCategories, sorting],
  );
  const pageResult = useMemo(
    () => paginateCategories(sortedCategories, pagination),
    [sortedCategories, pagination],
  );
  const effectivePagination = useMemo(
    () => ({ ...pagination, pageIndex: pageResult.pageIndex }),
    [pagination, pageResult.pageIndex],
  );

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
    setPagination(nextPagination);
  };

  const handleOpenCreate = useCallback((): void => {
    setAnnouncement(null);
    setFormDialog({ mode: "create", category: null });
  }, []);

  const handleEdit = useCallback((category: Category): void => {
    setAnnouncement(null);
    setFormDialog({ mode: "edit", category });
  }, []);

  const handleDelete = useCallback((category: Category): void => {
    setAnnouncement(null);
    setDeleteCategory(category);
  }, []);

  const handleFormSubmit = (values: CategoryFormValues): void => {
    if (!formDialog) {
      return;
    }

    const now = new Date().toISOString();

    if (formDialog.mode === "edit") {
      const input = toUpdateCategoryInput(values);
      const targetId = formDialog.category.id;

      setCategories((previous) =>
        previous.map((category) =>
          category.id === targetId
            ? {
                ...category,
                name: input.name ?? category.name,
                slug: input.slug ?? category.slug,
                description: input.description ?? null,
                imageUrl: input.imageUrl ?? null,
                parentId: input.parentId ?? null,
                isActive: input.isActive ?? category.isActive,
                sortOrder: input.sortOrder ?? category.sortOrder,
                updatedAt: now,
              }
            : category,
        ),
      );
      setAnnouncement(`“${values.name.trim()}” was updated.`);
    } else {
      const input = toCreateCategoryInput(values);
      const newCategory: Category = {
        id: crypto.randomUUID(),
        name: input.name,
        slug: input.slug ?? normalizeCategorySlug(input.name),
        description: input.description ?? null,
        imageUrl: input.imageUrl ?? null,
        parentId: input.parentId ?? null,
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };

      setCategories((previous) => [...previous, newCategory]);
      setAnnouncement(`“${newCategory.name}” was created.`);
    }

    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    setFormDialog(null);
  };

  const handleConfirmDelete = (): void => {
    if (!deleteCategory) {
      return;
    }

    const now = new Date().toISOString();
    const target = deleteCategory;

    setCategories((previous) =>
      previous.map((category) =>
        category.id === target.id
          ? { ...category, deletedAt: now, updatedAt: now }
          : category,
      ),
    );
    setDeleteCategory(null);
    setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    setAnnouncement(`“${target.name}” was deleted.`);
  };

  const formMode: CategoryFormMode = formDialog?.mode ?? "create";
  const deleteActiveChildCount = deleteCategory
    ? getActiveChildren(categories, deleteCategory.id).length
    : 0;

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

      <CategorySummaryCards summary={summary} />

      <div className="space-y-4">
        <CategoryToolbar
          filters={filters}
          parentOptions={parentFilterOptions}
          hasActiveFilters={hasActiveFilters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
        />

        <CategoryDataTable
          rows={pageResult.items}
          totalCount={pageResult.total}
          pageCount={pageResult.pageCount}
          pagination={effectivePagination}
          sorting={sorting}
          startIndex={pageResult.startIndex}
          endIndex={pageResult.endIndex}
          hasAnyCategories={summary.total > 0}
          hasActiveFilters={hasActiveFilters}
          parentNameMap={parentNameMap}
          onSortingChange={handleSortingChange}
          onPaginationChange={handlePaginationChange}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onAdd={handleOpenCreate}
          onClearFilters={handleClearFilters}
        />
      </div>

      <CategoryFormDialog
        open={formDialog !== null}
        mode={formMode}
        category={formDialog?.category ?? null}
        categories={categories}
        onOpenChange={(open) => {
          if (!open) {
            setFormDialog(null);
          }
        }}
        onSubmit={handleFormSubmit}
      />

      <CategoryDeleteDialog
        category={deleteCategory}
        activeChildCount={deleteActiveChildCount}
        onCancel={() => {
          setDeleteCategory(null);
        }}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
