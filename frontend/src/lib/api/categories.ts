import { z } from "zod";

import type {
  CategoryListQuery,
  CategoryPaginatedResponse,
  CategoryResponse,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/types/categories";

import { apiRequestJson, apiRequestVoid } from "./client";
import type { ApiQueryParams } from "./client";

const PUBLIC_CATEGORIES_PATH = "/categories";
const ADMIN_CATEGORIES_PATH = "/admin/categories";

const categoryResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  imageUrl: z.string().nullable(),
  parentId: z.string().nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const categoryPaginationSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1).max(100),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(0),
});

const paginatedCategoriesSchema = z.object({
  items: z.array(categoryResponseSchema),
  pagination: categoryPaginationSchema,
});

type RequestOptions = {
  signal?: AbortSignal;
};

function toListQueryParams(query: CategoryListQuery): ApiQueryParams {
  return {
    page: query.page,
    limit: query.limit,
    search: query.search,
    parentId: query.parentId,
    sortBy: query.sortBy,
    sortDirection: query.sortDirection,
  };
}

function getAdminCategoryPath(id: string): string {
  return `${ADMIN_CATEGORIES_PATH}/${encodeURIComponent(id)}`;
}

function getPublicCategoryPath(id: string): string {
  return `${PUBLIC_CATEGORIES_PATH}/${encodeURIComponent(id)}`;
}

export async function listPublicCategories(
  query: CategoryListQuery,
  options: RequestOptions = {},
): Promise<CategoryPaginatedResponse> {
  return apiRequestJson(PUBLIC_CATEGORIES_PATH, {
    method: "GET",
    query: toListQueryParams(query),
    signal: options.signal,
    schema: paginatedCategoriesSchema,
  });
}

export async function getPublicCategoryById(
  id: string,
  options: RequestOptions = {},
): Promise<CategoryResponse> {
  return apiRequestJson(getPublicCategoryPath(id), {
    method: "GET",
    signal: options.signal,
    schema: categoryResponseSchema,
  });
}

export async function getPublicCategoryBySlug(
  slug: string,
  options: RequestOptions = {},
): Promise<CategoryResponse> {
  return apiRequestJson(
    `${PUBLIC_CATEGORIES_PATH}/slug/${encodeURIComponent(slug)}`,
    {
      method: "GET",
      signal: options.signal,
      schema: categoryResponseSchema,
    },
  );
}

export async function listAdminCategories(
  query: CategoryListQuery,
  options: RequestOptions = {},
): Promise<CategoryPaginatedResponse> {
  return apiRequestJson(ADMIN_CATEGORIES_PATH, {
    method: "GET",
    query: toListQueryParams(query),
    signal: options.signal,
    schema: paginatedCategoriesSchema,
  });
}

export async function createCategory(
  input: CreateCategoryInput,
  options: RequestOptions = {},
): Promise<CategoryResponse> {
  return apiRequestJson(ADMIN_CATEGORIES_PATH, {
    method: "POST",
    body: input,
    signal: options.signal,
    schema: categoryResponseSchema,
  });
}

export async function updateCategory(
  id: string,
  input: UpdateCategoryInput,
  options: RequestOptions = {},
): Promise<CategoryResponse> {
  return apiRequestJson(getAdminCategoryPath(id), {
    method: "PATCH",
    body: input,
    signal: options.signal,
    schema: categoryResponseSchema,
  });
}

export async function deleteCategory(
  id: string,
  options: RequestOptions = {},
): Promise<void> {
  return apiRequestVoid(getAdminCategoryPath(id), {
    method: "DELETE",
    signal: options.signal,
  });
}
