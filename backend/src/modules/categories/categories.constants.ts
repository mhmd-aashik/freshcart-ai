export const CATEGORY_NAME_MAX_LENGTH = 100;
export const CATEGORY_SLUG_MAX_LENGTH = 120;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 1000;
export const CATEGORY_IMAGE_URL_MAX_LENGTH = 2048;
export const CATEGORY_SEARCH_MAX_LENGTH = 100;
export const CATEGORY_SORT_ORDER_MAX = 2_147_483_647;

export const CATEGORY_DEFAULT_PAGE = 1;
export const CATEGORY_DEFAULT_LIMIT = 20;
export const CATEGORY_MAX_LIMIT = 100;
export const CATEGORY_MAX_PAGE = 1_000_000;

export const CATEGORY_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const CATEGORY_SORT_FIELDS = ["sortOrder", "name", "createdAt"] as const;

export type CategorySortField = (typeof CATEGORY_SORT_FIELDS)[number];

export const CATEGORY_SORT_DIRECTIONS = ["asc", "desc"] as const;

export type CategorySortDirection = (typeof CATEGORY_SORT_DIRECTIONS)[number];

export const DEFAULT_CATEGORY_SORT_FIELD: CategorySortField = "sortOrder";
export const DEFAULT_CATEGORY_SORT_DIRECTION: CategorySortDirection = "asc";

export const CATEGORY_ERROR_CODES = {
  notFound: "CATEGORY_NOT_FOUND",
  slugConflict: "CATEGORY_SLUG_CONFLICT",
  hasActiveChildren: "CATEGORY_HAS_ACTIVE_CHILDREN",
  invalidParent: "CATEGORY_INVALID_PARENT",
  invalidHierarchy: "CATEGORY_INVALID_HIERARCHY",
  invalidSlug: "CATEGORY_INVALID_SLUG",
  updateEmpty: "CATEGORY_UPDATE_EMPTY",
} as const;
