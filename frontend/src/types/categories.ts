export const CATEGORY_SORT_FIELDS = ["sortOrder", "name", "createdAt"] as const;

export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];

export const CATEGORY_SORT_DIRECTIONS = ["asc", "desc"] as const;

export type CategorySortDirection = (typeof CATEGORY_SORT_DIRECTIONS)[number];

export type Category = {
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
  deletedAt: string | null;
};

/**
 * Mirrors the backend category response DTO. The backend keeps `deletedAt`
 * internally for soft deletion but never exposes it over HTTP.
 */
export type CategoryResponse = Omit<Category, "deletedAt">;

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
