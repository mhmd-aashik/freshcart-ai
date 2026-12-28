"use client";

import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCategoryDate } from "@/lib/categories/category-table";
import type { CategoryResponse } from "@/types/categories";

import { CategoryImage } from "./CategoryImage";
import { CategoryRowActions } from "./CategoryRowActions";

export type CategoryTableMeta = {
  getParentName: (parentId: string | null) => string | null;
  onEdit: (category: CategoryResponse) => void;
  onDelete: (category: CategoryResponse) => void;
};

export const categoryTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  // TanStack Table v9 type-only phantom slot; ignored at runtime.
  tableMeta: {} as CategoryTableMeta,
});

export type CategoryTableFeatures = typeof categoryTableFeatures;

type SortableColumn = {
  getCanSort: () => boolean;
  getIsSorted: () => false | "asc" | "desc";
  getToggleSortingHandler: () => undefined | ((event: unknown) => void);
};

type SortableColumnHeaderProps = {
  label: string;
  column: SortableColumn;
};

function SortableColumnHeader({ label, column }: SortableColumnHeaderProps) {
  const sorted = column.getIsSorted();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="-ml-2 h-8 px-2 text-label font-medium text-muted-foreground hover:text-foreground"
      aria-label={`Sort by ${label.toLowerCase()}`}
      onClick={column.getToggleSortingHandler()}
      disabled={!column.getCanSort()}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp aria-hidden="true" className="size-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown aria-hidden="true" className="size-3.5" />
      ) : (
        <ChevronsUpDown aria-hidden="true" className="size-3.5" />
      )}
    </Button>
  );
}

const columnHelper = createColumnHelper<
  CategoryTableFeatures,
  CategoryResponse
>();

export const categoryColumns = columnHelper.columns([
  columnHelper.display({
    id: "image",
    header: "Image",
    enableSorting: false,
    cell: ({ row }) => (
      <CategoryImage src={row.original.imageUrl} name={row.original.name} />
    ),
  }),
  columnHelper.accessor("name", {
    header: ({ column }) => (
      <SortableColumnHeader label="Name" column={column} />
    ),
    enableSorting: true,
    sortDescFirst: false,
    cell: ({ row }) => (
      <span className="block max-w-[16rem] whitespace-normal font-medium text-foreground">
        {row.original.name}
      </span>
    ),
  }),
  columnHelper.accessor("slug", {
    header: "Slug",
    enableSorting: false,
    cell: ({ row }) => (
      <span className="font-mono text-caption text-muted-foreground">
        {row.original.slug}
      </span>
    ),
  }),
  columnHelper.display({
    id: "parent",
    header: "Parent",
    enableSorting: false,
    cell: ({ row, table }) => {
      const parentName = table.options.meta?.getParentName(
        row.original.parentId,
      );

      if (!parentName) {
        return (
          <span className="text-muted-foreground">
            <span aria-hidden="true">—</span>
            <span className="sr-only">No parent</span>
          </span>
        );
      }

      return <span className="text-body-sm">{parentName}</span>;
    },
  }),
  columnHelper.display({
    id: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => (
      <Badge variant={row.original.isActive ? "success" : "secondary"}>
        {row.original.isActive ? "Active" : "Inactive"}
      </Badge>
    ),
  }),
  columnHelper.accessor("sortOrder", {
    header: ({ column }) => (
      <SortableColumnHeader label="Sort order" column={column} />
    ),
    enableSorting: true,
    sortDescFirst: false,
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.sortOrder}</span>
    ),
  }),
  columnHelper.accessor("createdAt", {
    header: ({ column }) => (
      <SortableColumnHeader label="Created" column={column} />
    ),
    enableSorting: true,
    sortDescFirst: false,
    cell: ({ row }) => (
      <time
        dateTime={row.original.createdAt}
        className="tabular-nums whitespace-nowrap"
      >
        {formatCategoryDate(row.original.createdAt)}
      </time>
    ),
  }),
  columnHelper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    enableSorting: false,
    cell: ({ row, table }) => {
      const meta = table.options.meta;

      return (
        <CategoryRowActions
          categoryName={row.original.name}
          onEdit={() => {
            meta?.onEdit(row.original);
          }}
          onDelete={() => {
            meta?.onDelete(row.original);
          }}
        />
      );
    },
  }),
]);
