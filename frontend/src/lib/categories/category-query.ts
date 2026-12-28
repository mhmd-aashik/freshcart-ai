import {
  CATEGORY_SORT_FIELDS,
  type CategoryListQuery,
  type CategoryListQueryInput,
  type CategoryPaginationState,
  type CategorySortDirection,
  type CategorySortField,
  type CategorySortingState,
  type CategoryTableFilters,
} from "@/types/categories";

export const DEFAULT_CATEGORY_LIST_PAGE = 1;
export const DEFAULT_CATEGORY_LIST_LIMIT = 20;
const CATEGORY_LIST_MAX_LIMIT = 100;

function isCategorySortField(value: unknown): value is CategorySortField {
  return (
    typeof value === "string" &&
    CATEGORY_SORT_FIELDS.some((field) => field === value)
  );
}

function isCategorySortDirection(
  value: unknown,
): value is CategorySortDirection {
  return value === "asc" || value === "desc";
}

function normalizePage(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return DEFAULT_CATEGORY_LIST_PAGE;
  }

  return Math.max(DEFAULT_CATEGORY_LIST_PAGE, Math.trunc(value));
}

function normalizeLimit(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return DEFAULT_CATEGORY_LIST_LIMIT;
  }

  return Math.min(CATEGORY_LIST_MAX_LIMIT, Math.max(1, Math.trunc(value)));
}

/**
 * Produces a deterministic backend query shape for both requests and query
 * keys. Empty filters are omitted and defaults are explicit.
 */
export function normalizeCategoryListQuery(
  input: CategoryListQueryInput = {},
): CategoryListQuery {
  const search = typeof input.search === "string" ? input.search.trim() : "";
  const parentId =
    typeof input.parentId === "string" && input.parentId !== "all"
      ? input.parentId.trim()
      : "";

  return {
    page: normalizePage(input.page),
    limit: normalizeLimit(input.limit),
    ...(search.length > 0 ? { search } : {}),
    ...(parentId.length > 0 ? { parentId } : {}),
    sortBy: isCategorySortField(input.sortBy) ? input.sortBy : "sortOrder",
    sortDirection: isCategorySortDirection(input.sortDirection)
      ? input.sortDirection
      : "asc",
  };
}

export type CategoryListQuerySource = {
  filters: CategoryTableFilters;
  sorting: CategorySortingState;
  pagination: CategoryPaginationState;
  debouncedSearch: string;
};

/**
 * Maps controlled UI state to the backend's one-based pagination and query
 * parameters. The status filter is intentionally not sent because the current
 * backend query contract does not support it.
 */
export function toCategoryListQuery({
  filters,
  sorting,
  pagination,
  debouncedSearch,
}: CategoryListQuerySource): CategoryListQuery {
  return normalizeCategoryListQuery({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    parentId: filters.parentId,
    sortBy: sorting.sortBy,
    sortDirection: sorting.sortDirection,
  });
}
