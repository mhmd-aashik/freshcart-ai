"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  getPublicCategoryById,
  getPublicCategoryBySlug,
  listAdminCategories,
  listPublicCategories,
} from "@/lib/api/categories";
import { categoryKeys } from "@/lib/categories/category-keys";
import { normalizeCategoryListQuery } from "@/lib/categories/category-query";
import type {
  CategoryListQuery,
  CategoryListQueryInput,
  CategoryPaginatedResponse,
  CategoryResponse,
} from "@/types/categories";

export type CategoryQueryOptions = {
  enabled?: boolean;
};

const PARENT_OPTIONS_QUERY: CategoryListQuery = normalizeCategoryListQuery({
  page: 1,
  limit: 100,
  sortBy: "sortOrder",
  sortDirection: "asc",
});

function selectRootCategories(
  response: CategoryPaginatedResponse,
): CategoryResponse[] {
  return response.items.filter((category) => category.parentId === null);
}

export function usePublicCategories(
  queryInput: CategoryListQueryInput = {},
  options: CategoryQueryOptions = {},
) {
  const query = normalizeCategoryListQuery(queryInput);

  return useQuery({
    queryKey: categoryKeys.publicList(query),
    queryFn: ({ signal }) => listPublicCategories(query, { signal }),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

export function usePublicCategory(
  id: string | null | undefined,
  options: CategoryQueryOptions = {},
) {
  const categoryId = id ?? "";

  return useQuery({
    queryKey: categoryKeys.publicDetailById(categoryId),
    queryFn: ({ signal }) => getPublicCategoryById(categoryId, { signal }),
    enabled: categoryId.length > 0 && (options.enabled ?? true),
  });
}

export function usePublicCategoryBySlug(
  slug: string | null | undefined,
  options: CategoryQueryOptions = {},
) {
  const categorySlug = slug ?? "";

  return useQuery({
    queryKey: categoryKeys.publicDetailBySlug(categorySlug),
    queryFn: ({ signal }) => getPublicCategoryBySlug(categorySlug, { signal }),
    enabled: categorySlug.length > 0 && (options.enabled ?? true),
  });
}

export function useAdminCategories(
  queryInput: CategoryListQueryInput = {},
  options: CategoryQueryOptions = {},
) {
  const query = normalizeCategoryListQuery(queryInput);

  return useQuery({
    queryKey: categoryKeys.adminList(query),
    queryFn: ({ signal }) => listAdminCategories(query, { signal }),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });
}

/**
 * Derives root-category options from the first 100 administrative categories.
 * The current API has no root-only or status-only filter, so larger datasets
 * may require pagination or a dedicated backend endpoint in a future phase.
 */
export function useParentCategoryOptions(options: CategoryQueryOptions = {}) {
  return useQuery({
    queryKey: categoryKeys.adminParentOptions(),
    queryFn: ({ signal }) =>
      listAdminCategories(PARENT_OPTIONS_QUERY, { signal }),
    select: selectRootCategories,
    enabled: options.enabled ?? true,
  });
}
