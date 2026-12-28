import type { CategoryListQuery } from "@/types/categories";

import { normalizeCategoryListQuery } from "./category-query";

type CategoryQueryKey = readonly unknown[];

function allKeys(): CategoryQueryKey {
  return ["categories"];
}

function publicAllKeys(): CategoryQueryKey {
  return [...allKeys(), "public"];
}

function publicListKeys(): CategoryQueryKey {
  return [...publicAllKeys(), "list"];
}

function publicDetailKeys(): CategoryQueryKey {
  return [...publicAllKeys(), "detail"];
}

function adminAllKeys(): CategoryQueryKey {
  return [...allKeys(), "admin"];
}

function adminListKeys(): CategoryQueryKey {
  return [...adminAllKeys(), "list"];
}

/**
 * Centralized category query keys. Public, administrative, list, detail, and
 * parent-option caches are isolated from one another and list keys include the
 * complete normalized query so filtered/paginated results cannot collide.
 */
export const categoryKeys = {
  all: allKeys,
  publicAll: publicAllKeys,
  publicLists: publicListKeys,
  publicList: (query: CategoryListQuery): CategoryQueryKey => [
    ...publicListKeys(),
    normalizeCategoryListQuery(query),
  ],
  publicDetails: publicDetailKeys,
  publicDetailById: (id: string): CategoryQueryKey => [
    ...publicDetailKeys(),
    "id",
    id,
  ],
  publicDetailBySlug: (slug: string): CategoryQueryKey => [
    ...publicDetailKeys(),
    "slug",
    slug,
  ],
  adminAll: adminAllKeys,
  adminLists: adminListKeys,
  adminList: (query: CategoryListQuery): CategoryQueryKey => [
    ...adminListKeys(),
    normalizeCategoryListQuery(query),
  ],
  adminParentOptions: (): CategoryQueryKey => [
    ...adminAllKeys(),
    "parent-options",
  ],
} as const;
