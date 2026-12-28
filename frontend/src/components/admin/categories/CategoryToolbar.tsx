"use client";

import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CATEGORY_SEARCH_MAX_LENGTH } from "@/lib/validation/categories";
import type {
  CategoryResponse,
  CategoryTableFilters,
} from "@/types/categories";

export type CategoryToolbarProps = {
  filters: CategoryTableFilters;
  parentOptions: CategoryResponse[];
  parentOptionsLoading?: boolean;
  hasActiveFilters: boolean;
  onFiltersChange: (filters: CategoryTableFilters) => void;
  onClearFilters: () => void;
};

export function CategoryToolbar({
  filters,
  parentOptions,
  parentOptionsLoading = false,
  hasActiveFilters,
  onFiltersChange,
  onClearFilters,
}: CategoryToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5 lg:flex-row lg:items-end">
      <div className="min-w-0 flex-1 space-y-2">
        <Label htmlFor="category-search">Search categories</Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="category-search"
            type="search"
            value={filters.search}
            maxLength={CATEGORY_SEARCH_MAX_LENGTH}
            placeholder="Search by category name…"
            className="pl-9"
            onChange={(event) => {
              onFiltersChange({ ...filters, search: event.target.value });
            }}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-end">
        <div className="space-y-2">
          <Label htmlFor="category-status-filter">Status</Label>
          <Select value="all" disabled>
            <SelectTrigger
              id="category-status-filter"
              className="w-full lg:w-40"
              aria-describedby="category-status-filter-note"
            >
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <p
            id="category-status-filter-note"
            className="text-caption text-muted-foreground"
          >
            Status filtering isn&apos;t supported by the current API.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="category-parent-filter">Parent category</Label>
          <Select
            value={filters.parentId}
            onValueChange={(value) => {
              onFiltersChange({ ...filters, parentId: value });
            }}
            disabled={parentOptionsLoading}
          >
            <SelectTrigger
              id="category-parent-filter"
              className="w-full lg:w-48"
            >
              <SelectValue placeholder="All parents" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All parents</SelectItem>
              {parentOptions.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                  {category.isActive ? "" : " (inactive)"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 sm:col-span-2 lg:col-span-1"
            onClick={onClearFilters}
          >
            <X aria-hidden="true" />
            Clear filters
          </Button>
        ) : null}
      </div>
    </div>
  );
}
