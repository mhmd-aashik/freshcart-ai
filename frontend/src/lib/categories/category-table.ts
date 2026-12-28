import type {
  Category,
  CategoryPaginationState,
  CategorySortingState,
  CategorySummary,
  CategoryTableFilters,
} from "@/types/categories";

export const DEFAULT_CATEGORY_PAGE_SIZE = 10;
export const CATEGORY_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

export const DEFAULT_CATEGORY_FILTERS: CategoryTableFilters = {
  search: "",
  status: "all",
  parentId: "all",
};

export const DEFAULT_CATEGORY_SORTING: CategorySortingState = {
  sortBy: "sortOrder",
  sortDirection: "asc",
};

export const DEFAULT_CATEGORY_PAGINATION: CategoryPaginationState = {
  pageIndex: 0,
  pageSize: DEFAULT_CATEGORY_PAGE_SIZE,
};

export type CategoryPageResult = {
  items: Category[];
  total: number;
  pageCount: number;
  pageIndex: number;
  startIndex: number;
  endIndex: number;
};

const categoryNameCollator = new Intl.Collator("en", { sensitivity: "base" });

const categoryDateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * Admin lists only show non-deleted categories. Soft-deleted records remain in
 * the source array because their slugs stay reserved.
 */
export function getVisibleCategories(
  categories: readonly Category[],
): Category[] {
  return categories.filter((category) => (category.deletedAt ?? null) === null);
}

export function getCategorySummary(
  categories: readonly Category[],
): CategorySummary {
  const visible = getVisibleCategories(categories);
  const active = visible.filter((category) => category.isActive).length;

  return {
    total: visible.length,
    active,
    inactive: visible.length - active,
  };
}

export function filterCategories(
  categories: readonly Category[],
  filters: CategoryTableFilters,
): Category[] {
  const search = filters.search.trim().toLowerCase();

  return getVisibleCategories(categories).filter((category) => {
    if (search && !category.name.toLowerCase().includes(search)) {
      return false;
    }

    if (filters.status === "active" && !category.isActive) {
      return false;
    }

    if (filters.status === "inactive" && category.isActive) {
      return false;
    }

    if (filters.parentId !== "all" && category.parentId !== filters.parentId) {
      return false;
    }

    return true;
  });
}

function compareCategoryField(
  first: Category,
  second: Category,
  sortBy: CategorySortingState["sortBy"],
): number {
  switch (sortBy) {
    case "name":
      return categoryNameCollator.compare(first.name, second.name);
    case "createdAt":
      return first.createdAt.localeCompare(second.createdAt);
    case "sortOrder":
      return first.sortOrder - second.sortOrder;
  }
}

export function sortCategories(
  categories: readonly Category[],
  sorting: CategorySortingState,
): Category[] {
  const direction = sorting.sortDirection === "desc" ? -1 : 1;

  return [...categories].sort((first, second) => {
    const primary = compareCategoryField(first, second, sorting.sortBy);

    if (primary !== 0) {
      return primary * direction;
    }

    const byName = categoryNameCollator.compare(first.name, second.name);

    if (byName !== 0) {
      return byName;
    }

    return first.id.localeCompare(second.id);
  });
}

export function paginateCategories(
  categories: readonly Category[],
  pagination: CategoryPaginationState,
): CategoryPageResult {
  const total = categories.length;
  const pageSize = Math.max(1, pagination.pageSize);
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const maxPageIndex = Math.max(0, pageCount - 1);
  const pageIndex = Math.min(Math.max(0, pagination.pageIndex), maxPageIndex);
  const startOffset = pageIndex * pageSize;
  const items = categories.slice(startOffset, startOffset + pageSize);

  return {
    items,
    total,
    pageCount,
    pageIndex,
    startIndex: total === 0 ? 0 : startOffset + 1,
    endIndex: total === 0 ? 0 : startOffset + items.length,
  };
}

function compareByDefaultOrder(first: Category, second: Category): number {
  return (
    first.sortOrder - second.sortOrder ||
    categoryNameCollator.compare(first.name, second.name) ||
    first.id.localeCompare(second.id)
  );
}

export function getParentFilterOptions(
  categories: readonly Category[],
): Category[] {
  return getVisibleCategories(categories)
    .filter((category) => category.parentId === null)
    .sort(compareByDefaultOrder);
}

/**
 * Root categories that can be assigned as a parent for the form. An existing
 * inactive parent remains selectable for the category that already uses it.
 */
export function getAssignableParentOptions(
  categories: readonly Category[],
  editingCategory?: Category | null,
): Category[] {
  const currentParentId = editingCategory?.parentId ?? null;

  return getParentFilterOptions(categories).filter(
    (category) =>
      category.id !== editingCategory?.id &&
      (category.isActive || category.id === currentParentId),
  );
}

export function getCategoryById(
  categories: readonly Category[],
  categoryId: string,
): Category | undefined {
  return categories.find((category) => category.id === categoryId);
}

export function getCategoryNameMap(
  categories: readonly Category[],
): ReadonlyMap<string, string> {
  return new Map(
    categories.map((category) => [category.id, category.name] as const),
  );
}

export function getNonDeletedChildren(
  categories: readonly Category[],
  parentId: string,
): Category[] {
  return getVisibleCategories(categories).filter(
    (category) => category.parentId === parentId,
  );
}

export function getActiveChildren(
  categories: readonly Category[],
  parentId: string,
): Category[] {
  return getNonDeletedChildren(categories, parentId).filter(
    (category) => category.isActive,
  );
}

export function hasNonDeletedChildren(
  categories: readonly Category[],
  categoryId: string,
): boolean {
  return getNonDeletedChildren(categories, categoryId).length > 0;
}

/**
 * Slugs remain reserved after soft deletion to match the backend unique
 * constraint, so every stored category participates in this check.
 */
export function isSlugTaken(
  categories: readonly Category[],
  slug: string,
  excludeCategoryId?: string,
): boolean {
  const normalized = slug.trim().toLowerCase();

  if (!normalized) {
    return false;
  }

  return categories.some(
    (category) =>
      category.id !== excludeCategoryId &&
      category.slug.toLowerCase() === normalized,
  );
}

export function formatCategoryDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return categoryDateFormatter.format(date);
}
