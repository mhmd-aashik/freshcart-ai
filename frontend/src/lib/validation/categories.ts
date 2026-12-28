import { z } from "zod";

import { normalizeCategorySlug } from "@/lib/categories/category-slug";
import {
  getActiveChildren,
  getCategoryById,
  hasNonDeletedChildren,
  isSlugTaken,
} from "@/lib/categories/category-table";
import type {
  Category,
  CategoryFormValues,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/types/categories";

export const CATEGORY_NAME_MAX_LENGTH = 100;
export const CATEGORY_SLUG_MAX_LENGTH = 120;
export const CATEGORY_DESCRIPTION_MAX_LENGTH = 1000;
export const CATEGORY_IMAGE_URL_MAX_LENGTH = 2048;
export const CATEGORY_SEARCH_MAX_LENGTH = 100;
export const CATEGORY_SORT_ORDER_MAX = 2_147_483_647;

export const CATEGORY_NO_PARENT_VALUE = "none";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const nameField = z
  .string()
  .trim()
  .min(1, "Category name is required")
  .max(
    CATEGORY_NAME_MAX_LENGTH,
    `Category name must be ${CATEGORY_NAME_MAX_LENGTH} characters or fewer`,
  );

function addSlugIssues(value: string, ctx: z.RefinementCtx): void {
  if (value.length > CATEGORY_SLUG_MAX_LENGTH) {
    ctx.addIssue({
      code: "custom",
      message: `Slug must be ${CATEGORY_SLUG_MAX_LENGTH} characters or fewer`,
    });
    return;
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
    ctx.addIssue({
      code: "custom",
      message: "Use lowercase letters, numbers, and single hyphens only",
    });
  }
}

const optionalSlugField = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value.length > 0) {
      addSlugIssues(value, ctx);
    }
  });

const requiredSlugField = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value.length === 0) {
      ctx.addIssue({ code: "custom", message: "Slug is required" });
      return;
    }

    addSlugIssues(value, ctx);
  });

const descriptionField = z
  .string()
  .trim()
  .max(
    CATEGORY_DESCRIPTION_MAX_LENGTH,
    `Description must be ${CATEGORY_DESCRIPTION_MAX_LENGTH} characters or fewer`,
  );

function createImageUrlField(existingImageUrl?: string | null) {
  const unchangedExistingValue = existingImageUrl?.trim();

  return z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value.length === 0) {
        return;
      }

      // Keep a previously stored value editable even if it is a local mock
      // data URI; newly entered values still follow the backend HTTP(S) rule.
      if (unchangedExistingValue && value === unchangedExistingValue) {
        return;
      }

      if (value.length > CATEGORY_IMAGE_URL_MAX_LENGTH) {
        ctx.addIssue({
          code: "custom",
          message: `Image URL must be ${CATEGORY_IMAGE_URL_MAX_LENGTH} characters or fewer`,
        });
        return;
      }

      try {
        const parsed = new URL(value);

        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          ctx.addIssue({
            code: "custom",
            message: "Image URL must start with http:// or https://",
          });
        }
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid image URL",
        });
      }
    });
}

const parentIdField = z.string().superRefine((value, ctx) => {
  const trimmed = value.trim();

  if (
    trimmed.length === 0 ||
    trimmed === CATEGORY_NO_PARENT_VALUE ||
    UUID_PATTERN.test(trimmed)
  ) {
    return;
  }

  ctx.addIssue({
    code: "custom",
    message: "Select a valid parent category",
  });
});

const sortOrderField = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    if (value.length === 0) {
      ctx.addIssue({ code: "custom", message: "Sort order is required" });
      return;
    }

    if (!/^\d+$/.test(value)) {
      ctx.addIssue({
        code: "custom",
        message: "Sort order must be a whole number",
      });
      return;
    }

    const numeric = Number(value);

    if (numeric < 0 || numeric > CATEGORY_SORT_ORDER_MAX) {
      ctx.addIssue({
        code: "custom",
        message: `Sort order must be between 0 and ${CATEGORY_SORT_ORDER_MAX.toLocaleString("en-US")}`,
      });
    }
  });

function createBaseFormShape(existingImageUrl?: string | null) {
  return {
    name: nameField,
    description: descriptionField,
    imageUrl: createImageUrlField(existingImageUrl),
    parentId: parentIdField,
    isActive: z.boolean(),
    sortOrder: sortOrderField,
  };
}

export const createCategoryFormSchema = z
  .object({
    ...createBaseFormShape(),
    slug: optionalSlugField,
  })
  .superRefine((values, ctx) => {
    if (
      values.name.length > 0 &&
      values.slug.length === 0 &&
      normalizeCategorySlug(values.name) === ""
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["slug"],
        message:
          "Enter a slug manually; this name does not contain letters or numbers",
      });
    }
  });

export function createEditCategoryFormSchema(existingImageUrl?: string | null) {
  return z.object({
    ...createBaseFormShape(existingImageUrl),
    slug: requiredSlugField,
  });
}

export const editCategoryFormSchema = createEditCategoryFormSchema();

function resolveParentId(value: string): string | null {
  const trimmed = value.trim();

  if (trimmed.length === 0 || trimmed === CATEGORY_NO_PARENT_VALUE) {
    return null;
  }

  return trimmed;
}

function resolveNullableText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function toCategoryFormValues(category?: Category): CategoryFormValues {
  if (!category) {
    return {
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      parentId: CATEGORY_NO_PARENT_VALUE,
      isActive: true,
      sortOrder: "0",
    };
  }

  return {
    name: category.name,
    slug: category.slug,
    description: category.description ?? "",
    imageUrl: category.imageUrl ?? "",
    parentId: category.parentId ?? CATEGORY_NO_PARENT_VALUE,
    isActive: category.isActive,
    sortOrder: String(category.sortOrder),
  };
}

export function toCreateCategoryInput(
  values: CategoryFormValues,
): CreateCategoryInput {
  const slug = values.slug.trim();

  return {
    name: values.name.trim(),
    ...(slug.length > 0 ? { slug } : {}),
    description: resolveNullableText(values.description),
    imageUrl: resolveNullableText(values.imageUrl),
    parentId: resolveParentId(values.parentId),
    isActive: values.isActive,
    sortOrder: Number(values.sortOrder),
  };
}

export function toUpdateCategoryInput(
  values: CategoryFormValues,
): UpdateCategoryInput {
  return {
    name: values.name.trim(),
    slug: values.slug.trim(),
    description: resolveNullableText(values.description),
    imageUrl: resolveNullableText(values.imageUrl),
    parentId: resolveParentId(values.parentId),
    isActive: values.isActive,
    sortOrder: Number(values.sortOrder),
  };
}

export type CategoryBusinessRuleErrors = {
  slug?: string;
  parentId?: string;
  isActive?: string;
  form?: string;
};

export type CategoryBusinessRuleInput = {
  categories: readonly Category[];
  values: CategoryFormValues;
  mode: "create" | "edit";
  editingCategoryId?: string;
};

/**
 * Client-side mirror of the category hierarchy and slug rules. The backend
 * remains authoritative once the API is connected in Phase 08C.
 */
export function validateCategoryBusinessRules({
  categories,
  values,
  mode,
  editingCategoryId,
}: CategoryBusinessRuleInput): CategoryBusinessRuleErrors {
  const errors: CategoryBusinessRuleErrors = {};
  const storedSlug =
    mode === "create" && values.slug.trim().length === 0
      ? normalizeCategorySlug(values.name)
      : values.slug.trim();

  if (
    storedSlug.length > 0 &&
    isSlugTaken(categories, storedSlug, editingCategoryId)
  ) {
    errors.slug = "A category with this slug already exists";
  }

  const parentId = resolveParentId(values.parentId);
  const editingCategory = editingCategoryId
    ? getCategoryById(categories, editingCategoryId)
    : undefined;

  if (parentId) {
    const parent = getCategoryById(categories, parentId);

    if (!parent || parent.deletedAt !== null) {
      errors.parentId = "Select an active parent category";
    } else if (editingCategoryId && parentId === editingCategoryId) {
      errors.parentId = "A category cannot be its own parent";
    } else if (!parent.isActive && parent.id !== editingCategory?.parentId) {
      errors.parentId = "Select an active parent category";
    } else if (parent.parentId !== null) {
      errors.parentId = "Categories can only be nested one level deep";
    }
  }

  if (editingCategoryId && editingCategory) {
    if (parentId && hasNonDeletedChildren(categories, editingCategoryId)) {
      errors.parentId = "Categories with subcategories must remain top-level";
    }

    if (
      editingCategory.isActive &&
      !values.isActive &&
      getActiveChildren(categories, editingCategoryId).length > 0
    ) {
      errors.isActive = "Deactivate its active subcategories first";
    }
  }

  return errors;
}
