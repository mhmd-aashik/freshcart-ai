"use client";

import { useCallback, useMemo } from "react";
import {
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  useTable,
} from "@tanstack/react-table";
import {
  ChevronLeft,
  ChevronRight,
  FolderTree,
  LoaderCircle,
  Plus,
  SearchX,
} from "lucide-react";

import { EmptyState } from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CATEGORY_PAGE_SIZE_OPTIONS,
  DEFAULT_CATEGORY_SORTING,
  formatCategoryDate,
} from "@/lib/categories/category-table";
import {
  CATEGORY_SORT_FIELDS,
  type CategoryPaginationState,
  type CategoryResponse,
  type CategorySortField,
  type CategorySortingState,
} from "@/types/categories";

import { CategoryImage } from "./CategoryImage";
import { CategoryRowActions } from "./CategoryRowActions";
import {
  categoryColumns,
  categoryTableFeatures,
  type CategoryTableMeta,
} from "./CategoryTableColumns";

export type CategoryDataTableProps = {
  rows: CategoryResponse[];
  totalCount: number;
  pageCount: number;
  pagination: CategoryPaginationState;
  sorting: CategorySortingState;
  startIndex: number;
  endIndex: number;
  hasActiveFilters: boolean;
  parentNameMap: ReadonlyMap<string, string>;
  isFetching?: boolean;
  onSortingChange: (sorting: CategorySortingState) => void;
  onPaginationChange: (pagination: CategoryPaginationState) => void;
  onEdit: (category: CategoryResponse) => void;
  onDelete: (category: CategoryResponse) => void;
  onAdd: () => void;
  onClearFilters: () => void;
};

function isCategorySortField(value: string): value is CategorySortField {
  return CATEGORY_SORT_FIELDS.some((field) => field === value);
}

export function CategoryDataTable({
  rows,
  totalCount,
  pageCount,
  pagination,
  sorting,
  startIndex,
  endIndex,
  hasActiveFilters,
  parentNameMap,
  isFetching = false,
  onSortingChange,
  onPaginationChange,
  onEdit,
  onDelete,
  onAdd,
  onClearFilters,
}: CategoryDataTableProps) {
  const sortingState = useMemo<SortingState>(
    () => [
      {
        id: sorting.sortBy,
        desc: sorting.sortDirection === "desc",
      },
    ],
    [sorting.sortBy, sorting.sortDirection],
  );

  const paginationState = useMemo<PaginationState>(
    () => ({
      pageIndex: pagination.pageIndex,
      pageSize: pagination.pageSize,
    }),
    [pagination.pageIndex, pagination.pageSize],
  );

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next =
      typeof updater === "function" ? updater(sortingState) : updater;
    const first = next[0];

    if (!first || !isCategorySortField(first.id)) {
      onSortingChange(DEFAULT_CATEGORY_SORTING);
      return;
    }

    onSortingChange({
      sortBy: first.id,
      sortDirection: first.desc ? "desc" : "asc",
    });
  };

  const handlePaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next =
      typeof updater === "function" ? updater(paginationState) : updater;

    onPaginationChange({
      pageIndex: next.pageIndex,
      pageSize: next.pageSize,
    });
  };

  const getParentName = useCallback(
    (parentId: string | null): string | null =>
      parentId ? (parentNameMap.get(parentId) ?? null) : null,
    [parentNameMap],
  );

  const tableMeta = useMemo<CategoryTableMeta>(
    () => ({
      getParentName,
      onEdit,
      onDelete,
    }),
    [getParentName, onEdit, onDelete],
  );

  const table = useTable({
    features: categoryTableFeatures,
    columns: categoryColumns,
    data: rows,
    state: {
      sorting: sortingState,
      pagination: paginationState,
    },
    onSortingChange: handleSortingChange,
    onPaginationChange: handlePaginationChange,
    manualSorting: true,
    manualPagination: true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    pageCount: Math.max(1, pageCount),
    rowCount: totalCount,
    getRowId: (row) => row.id,
    meta: tableMeta,
  });

  if (rows.length === 0) {
    if (totalCount > 0) {
      return (
        <EmptyState
          title="No categories on this page"
          description="The category list changed. Return to the first page to see available categories."
          icon={FolderTree}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onPaginationChange({ ...pagination, pageIndex: 0 });
              }}
            >
              Back to first page
            </Button>
          }
        />
      );
    }

    if (hasActiveFilters) {
      return (
        <EmptyState
          title="No categories match your filters"
          description="Try adjusting your search or clearing the filters."
          icon={SearchX}
          action={
            <Button type="button" variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }

    return (
      <EmptyState
        title="No categories yet"
        description="Create your first category to start organizing products."
        icon={FolderTree}
        action={
          <Button type="button" onClick={onAdd}>
            <Plus aria-hidden="true" />
            Add category
          </Button>
        }
      />
    );
  }

  const tableRows = table.getRowModel().rows;

  return (
    <div
      aria-busy={isFetching}
      className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
    >
      <div className="hidden md:block">
        <Table>
          <TableCaption className="sr-only">Categories</TableCaption>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const ariaSort =
                    sorted === "asc"
                      ? "ascending"
                      : sorted === "desc"
                        ? "descending"
                        : header.column.getCanSort()
                          ? "none"
                          : undefined;

                  return (
                    <TableHead key={header.id} scope="col" aria-sort={ariaSort}>
                      {header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {tableRows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="p-4 md:hidden">
        <ul aria-label="Category cards" className="space-y-3">
          {tableRows.map((row) => {
            const category = row.original;
            const parentName = category.parentId
              ? (parentNameMap.get(category.parentId) ?? null)
              : null;

            return (
              <li
                key={row.id}
                className="rounded-xl border border-border bg-background p-4"
              >
                <div className="flex items-start gap-3">
                  <CategoryImage src={category.imageUrl} name={category.name} />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 font-medium break-words text-foreground">
                        {category.name}
                      </p>
                      <CategoryRowActions
                        categoryName={category.name}
                        onEdit={() => {
                          onEdit(category);
                        }}
                        onDelete={() => {
                          onDelete(category);
                        }}
                      />
                    </div>
                    <p className="font-mono text-caption break-all text-muted-foreground">
                      {category.slug}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={category.isActive ? "success" : "secondary"}
                      >
                        {category.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <span className="text-caption text-muted-foreground">
                        {parentName
                          ? `Parent: ${parentName}`
                          : "Top-level category"}
                      </span>
                    </div>
                    <dl className="grid grid-cols-2 gap-3 pt-1 text-caption">
                      <div className="space-y-0.5">
                        <dt className="text-muted-foreground">Sort order</dt>
                        <dd className="font-medium tabular-nums">
                          {category.sortOrder}
                        </dd>
                      </div>
                      <div className="space-y-0.5">
                        <dt className="text-muted-foreground">Created</dt>
                        <dd className="font-medium">
                          <time dateTime={category.createdAt}>
                            {formatCategoryDate(category.createdAt)}
                          </time>
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <p
            role="status"
            aria-live="polite"
            className="text-body-sm text-muted-foreground"
          >
            Showing {startIndex}–{endIndex} of {totalCount}{" "}
            {totalCount === 1 ? "category" : "categories"}
          </p>
          {isFetching ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-caption text-muted-foreground"
            >
              <LoaderCircle
                aria-hidden="true"
                className="size-3.5 animate-spin motion-reduce:animate-none"
              />
              Refreshing…
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Label
              htmlFor="category-page-size"
              className="text-body-sm text-muted-foreground"
            >
              Rows per page
            </Label>
            <Select
              value={String(pagination.pageSize)}
              onValueChange={(value) => {
                const nextSize = Number(value);

                if (Number.isFinite(nextSize)) {
                  table.setPageSize(nextSize);
                }
              }}
            >
              <SelectTrigger
                id="category-page-size"
                size="sm"
                className="w-[74px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_PAGE_SIZE_OPTIONS.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-start">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                table.previousPage();
              }}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
            <span className="px-1 text-body-sm whitespace-nowrap text-muted-foreground">
              Page {pagination.pageIndex + 1} of {Math.max(1, pageCount)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                table.nextPage();
              }}
              disabled={!table.getCanNextPage()}
            >
              Next
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
