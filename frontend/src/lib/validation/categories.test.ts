import { describe, expect, it } from "vitest";

import { MOCK_CATEGORIES } from "@/lib/categories/mock-categories";
import type { CategoryFormValues } from "@/types/categories";

import {
  CATEGORY_NO_PARENT_VALUE,
  CATEGORY_SORT_ORDER_MAX,
  createCategoryFormSchema,
  createEditCategoryFormSchema,
  editCategoryFormSchema,
  toCategoryFormValues,
  toCreateCategoryInput,
  toUpdateCategoryInput,
  validateCategoryBusinessRules,
} from "./categories";

const categoryId = (slug: string): string => {
  const category = MOCK_CATEGORIES.find((item) => item.slug === slug);

  if (!category) {
    throw new Error(`Missing mock category: ${slug}`);
  }

  return category.id;
};

const validFormValues: CategoryFormValues = {
  name: "Fresh Herbs",
  slug: "",
  description: "",
  imageUrl: "",
  parentId: CATEGORY_NO_PARENT_VALUE,
  isActive: true,
  sortOrder: "0",
};

describe("createCategoryFormSchema", () => {
  it("accepts a minimal form and trims the name", () => {
    const result = createCategoryFormSchema.safeParse({
      ...validFormValues,
      name: "  Fresh Herbs  ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.name).toBe("Fresh Herbs");
    }
  });

  it("requires a non-blank name and enforces the maximum length", () => {
    const blank = createCategoryFormSchema.safeParse({
      ...validFormValues,
      name: "   ",
    });
    const tooLong = createCategoryFormSchema.safeParse({
      ...validFormValues,
      name: "a".repeat(101),
    });

    expect(blank.success).toBe(false);
    expect(tooLong.success).toBe(false);

    if (!blank.success) {
      expect(blank.error.issues[0]?.message).toBe("Category name is required");
    }
  });

  it("requires a valid slug when provided", () => {
    const invalid = createCategoryFormSchema.safeParse({
      ...validFormValues,
      slug: "Fresh Herbs",
    });
    const tooLong = createCategoryFormSchema.safeParse({
      ...validFormValues,
      slug: "a".repeat(121),
    });

    expect(invalid.success).toBe(false);
    expect(tooLong.success).toBe(false);
  });

  it("rejects a name that cannot generate a slug when slug is blank", () => {
    const result = createCategoryFormSchema.safeParse({
      ...validFormValues,
      name: "!!!",
      slug: "",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["slug"]);
    }
  });

  it("validates optional description and image URL limits and protocols", () => {
    const valid = createCategoryFormSchema.safeParse({
      ...validFormValues,
      description: "Fresh from the farm",
      imageUrl: "https://example.com/herbs.jpg",
    });
    const invalidProtocol = createCategoryFormSchema.safeParse({
      ...validFormValues,
      imageUrl: "ftp://example.com/herbs.jpg",
    });
    const invalidUrl = createCategoryFormSchema.safeParse({
      ...validFormValues,
      imageUrl: "not-a-url",
    });
    const tooLongDescription = createCategoryFormSchema.safeParse({
      ...validFormValues,
      description: "a".repeat(1001),
    });

    expect(valid.success).toBe(true);
    expect(invalidProtocol.success).toBe(false);
    expect(invalidUrl.success).toBe(false);
    expect(tooLongDescription.success).toBe(false);
  });

  it("validates parent IDs and sort order values", () => {
    const valid = createCategoryFormSchema.safeParse({
      ...validFormValues,
      parentId: categoryId("vegetables"),
      sortOrder: String(CATEGORY_SORT_ORDER_MAX),
    });
    const invalidParent = createCategoryFormSchema.safeParse({
      ...validFormValues,
      parentId: "not-a-uuid",
    });
    const negativeSort = createCategoryFormSchema.safeParse({
      ...validFormValues,
      sortOrder: "-1",
    });
    const decimalSort = createCategoryFormSchema.safeParse({
      ...validFormValues,
      sortOrder: "1.5",
    });
    const excessiveSort = createCategoryFormSchema.safeParse({
      ...validFormValues,
      sortOrder: String(CATEGORY_SORT_ORDER_MAX + 1),
    });

    expect(valid.success).toBe(true);
    expect(invalidParent.success).toBe(false);
    expect(negativeSort.success).toBe(false);
    expect(decimalSort.success).toBe(false);
    expect(excessiveSort.success).toBe(false);
  });
});

describe("editCategoryFormSchema", () => {
  it("requires a slug when editing", () => {
    const result = editCategoryFormSchema.safeParse({
      ...validFormValues,
      slug: "",
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("Slug is required");
    }
  });

  it("accepts a complete valid edit form", () => {
    const result = editCategoryFormSchema.safeParse({
      ...validFormValues,
      slug: "fresh-herbs",
    });

    expect(result.success).toBe(true);
  });

  it("allows an unchanged stored mock image URL but rejects a new non-HTTP URL", () => {
    const storedImage = "data:image/svg+xml;charset=utf-8,%3Csvg%2F%3E";
    const schema = createEditCategoryFormSchema(storedImage);
    const unchanged = schema.safeParse({
      ...validFormValues,
      slug: "fresh-herbs",
      imageUrl: storedImage,
    });
    const changed = schema.safeParse({
      ...validFormValues,
      slug: "fresh-herbs",
      imageUrl: "data:image/svg+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E",
    });

    expect(unchanged.success).toBe(true);
    expect(changed.success).toBe(false);
  });
});

describe("category form conversions", () => {
  it("creates default values for a new category", () => {
    expect(toCategoryFormValues()).toEqual({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      parentId: CATEGORY_NO_PARENT_VALUE,
      isActive: true,
      sortOrder: "0",
    });
  });

  it("maps an existing category into form values", () => {
    const category = MOCK_CATEGORIES.find(
      (item) => item.slug === "leafy-greens",
    );

    if (!category) {
      throw new Error("Missing leafy-greens mock category");
    }

    expect(toCategoryFormValues(category)).toEqual({
      name: "Leafy Greens",
      slug: "leafy-greens",
      description: "Spinach, kale, lettuce, and more.",
      imageUrl: category.imageUrl,
      parentId: categoryId("vegetables"),
      isActive: true,
      sortOrder: "11",
    });
  });

  it("converts create form values to a create payload", () => {
    expect(
      toCreateCategoryInput({
        name: "  Fresh Herbs ",
        slug: "   ",
        description: "  ",
        imageUrl: " https://example.com/herbs.jpg ",
        parentId: CATEGORY_NO_PARENT_VALUE,
        isActive: false,
        sortOrder: " 7 ",
      }),
    ).toEqual({
      name: "Fresh Herbs",
      description: null,
      imageUrl: "https://example.com/herbs.jpg",
      parentId: null,
      isActive: false,
      sortOrder: 7,
    });
  });

  it("includes the slug in create payloads when supplied", () => {
    const input = toCreateCategoryInput({
      ...validFormValues,
      slug: " fresh-herbs ",
      parentId: categoryId("vegetables"),
    });

    expect(input.slug).toBe("fresh-herbs");
    expect(input.parentId).toBe(categoryId("vegetables"));
  });

  it("converts update form values to an update payload", () => {
    expect(
      toUpdateCategoryInput({
        ...validFormValues,
        name: "Updated",
        slug: "updated",
        description: "A description",
        imageUrl: "",
        parentId: categoryId("vegetables"),
        isActive: false,
        sortOrder: "4",
      }),
    ).toEqual({
      name: "Updated",
      slug: "updated",
      description: "A description",
      imageUrl: null,
      parentId: categoryId("vegetables"),
      isActive: false,
      sortOrder: 4,
    });
  });
});

describe("validateCategoryBusinessRules", () => {
  it("accepts a valid new category under an active root", () => {
    expect(
      validateCategoryBusinessRules({
        categories: MOCK_CATEGORIES,
        values: {
          ...validFormValues,
          name: "Fresh Herbs",
          parentId: categoryId("vegetables"),
        },
        mode: "create",
      }),
    ).toEqual({});
  });

  it("rejects duplicate slugs, including soft-deleted reservations", () => {
    const duplicate = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: { ...validFormValues, name: "Vegetables" },
      mode: "create",
    });
    const deletedDuplicate = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Seasonal Bundles",
        slug: "seasonal-bundles",
      },
      mode: "create",
    });

    expect(duplicate.slug).toBe("A category with this slug already exists");
    expect(deletedDuplicate.slug).toBe(
      "A category with this slug already exists",
    );
  });

  it("allows a category to keep its own slug", () => {
    const errors = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Vegetables",
        slug: "vegetables",
      },
      mode: "edit",
      editingCategoryId: categoryId("vegetables"),
    });

    expect(errors).toEqual({});
  });

  it("rejects missing, deleted, inactive, and non-root parents", () => {
    const missing = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Herbs",
        parentId: "10000000-0000-4000-8000-999999999999",
      },
      mode: "create",
    });
    const inactive = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Herbs",
        parentId: categoryId("household"),
      },
      mode: "create",
    });
    const nested = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Herbs",
        parentId: categoryId("leafy-greens"),
      },
      mode: "create",
    });
    const deleted = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Herbs",
        parentId: categoryId("seasonal-bundles"),
      },
      mode: "create",
    });

    expect(missing.parentId).toBe("Select an active parent category");
    expect(inactive.parentId).toBe("Select an active parent category");
    expect(nested.parentId).toBe(
      "Categories can only be nested one level deep",
    );
    expect(deleted.parentId).toBe("Select an active parent category");
  });

  it("rejects self-parenting and moving a category with children", () => {
    const selfParent = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Household",
        slug: "household",
        parentId: categoryId("household"),
      },
      mode: "edit",
      editingCategoryId: categoryId("household"),
    });
    const withChildren = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Vegetables",
        slug: "vegetables",
        parentId: categoryId("fruits"),
      },
      mode: "edit",
      editingCategoryId: categoryId("vegetables"),
    });

    expect(selfParent.parentId).toBe("A category cannot be its own parent");
    expect(withChildren.parentId).toBe(
      "Categories with subcategories must remain top-level",
    );
  });

  it("blocks deactivating a category with active children", () => {
    const blocked = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Vegetables",
        slug: "vegetables",
        isActive: false,
      },
      mode: "edit",
      editingCategoryId: categoryId("vegetables"),
    });
    const allowed = validateCategoryBusinessRules({
      categories: MOCK_CATEGORIES,
      values: {
        ...validFormValues,
        name: "Cheese",
        slug: "cheese",
        isActive: false,
      },
      mode: "edit",
      editingCategoryId: categoryId("cheese"),
    });

    expect(blocked.isActive).toBe("Deactivate its active subcategories first");
    expect(allowed).toEqual({});
  });
});
