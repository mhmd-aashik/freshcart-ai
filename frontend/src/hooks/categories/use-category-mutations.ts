"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/api/categories";
import { categoryKeys } from "@/lib/categories/category-keys";
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/types/categories";
import type { QueryClient } from "@tanstack/react-query";

export type UpdateCategoryVariables = {
  id: string;
  input: UpdateCategoryInput;
};

async function invalidateAdminCategoryQueries(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: categoryKeys.adminLists(),
    }),
    queryClient.invalidateQueries({
      queryKey: categoryKeys.adminParentOptions(),
    }),
  ]);
}

async function invalidatePublicCategoryQueries(
  queryClient: QueryClient,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: categoryKeys.publicLists(),
    }),
    queryClient.invalidateQueries({
      queryKey: categoryKeys.publicDetails(),
    }),
  ]);
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateCategoryInput) => createCategory(input),
    onSuccess: async () => {
      await Promise.all([
        invalidateAdminCategoryQueries(queryClient),
        queryClient.invalidateQueries({
          queryKey: categoryKeys.publicLists(),
        }),
      ]);
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: UpdateCategoryVariables) =>
      updateCategory(id, input),
    onSuccess: async () => {
      await Promise.all([
        invalidateAdminCategoryQueries(queryClient),
        invalidatePublicCategoryQueries(queryClient),
      ]);
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: async () => {
      await Promise.all([
        invalidateAdminCategoryQueries(queryClient),
        invalidatePublicCategoryQueries(queryClient),
      ]);
    },
  });
}
