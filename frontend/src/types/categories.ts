export const CATEGORY_SORT_FIELDS = ["sortOrder", "name", "createdAt"] as const;

export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];

export const CATEGORY_SORT_DIRECTIONS = ["asc", "desc"] as const;

export type CategorySortDirection = (typeof CATEGORY_SORT_DIRECTIONS)[number];

/**
 * Mirrors the backend category response DTO. The backend keeps `deletedAt`
 * internally for soft deletion but never exposes it over HTTP.
 */
export type CategoryResponse = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

/**
 * Internal/legacy UI model retained for the mock helpers used by existing
 * tests. Runtime API components consume `CategoryResponse`.
 */
export type Category = CategoryResponse & {
  deletedAt?: string | null;
};

export type CategoryPagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type CategoryPaginatedResponse = {
  items: CategoryResponse[];
  pagination: CategoryPagination;
};

export type CategoryListQuery = {
  page: number;
  limit: number;
  search?: string;
  parentId?: string;
  sortBy: CategorySortField;
  sortDirection: CategorySortDirection;
};

export type CategoryListQueryInput = {
  page?: number;
  limit?: number;
  search?: string;
  parentId?: string | null;
  sortBy?: CategorySortField;
  sortDirection?: CategorySortDirection;
};

export type CategoryStatusFilter = "all" | "active" | "inactive";

export type CategoryParentFilter = "all" | string;

export type CategoryTableFilters = {
  search: string;
  status: CategoryStatusFilter;
  parentId: CategoryParentFilter;
};

export type CategorySortingState = {
  sortBy: CategorySortField;
  sortDirection: CategorySortDirection;
};

export type CategoryPaginationState = {
  pageIndex: number;
  pageSize: number;
};

export type CategorySummary = {
  total: number;
  active: number;
  inactive: number;
};

export type CategoryFormMode = "create" | "edit";

export type CategoryFormValues = {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  parentId: string;
  isActive: boolean;
  sortOrder: string;
};

export type CategoryFormField = keyof CategoryFormValues;

export type CategoryFormFieldErrors = Partial<
  Record<CategoryFormField, string>
>;

export type CreateCategoryInput = {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};

export type UpdateCategoryInput = {
  name?: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};
