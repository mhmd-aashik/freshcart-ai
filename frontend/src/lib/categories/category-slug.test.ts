import { describe, expect, it } from "vitest";

import {
  CATEGORY_SLUG_MAX_LENGTH,
  isValidCategorySlug,
  normalizeCategorySlug,
} from "./category-slug";

describe("normalizeCategorySlug", () => {
  it("lowercases, trims, and collapses separators into single hyphens", () => {
    expect(normalizeCategorySlug("  Fresh & Organic   Vegetables! ")).toBe(
      "fresh-organic-vegetables",
    );
  });

  it("removes accents and apostrophes", () => {
    expect(normalizeCategorySlug("Café Crème")).toBe("cafe-creme");
    expect(normalizeCategorySlug("Mom's Picks")).toBe("moms-picks");
    expect(normalizeCategorySlug("Chef’s Specials")).toBe("chefs-specials");
  });

  it("truncates to the backend maximum without leaving a trailing hyphen", () => {
    const input = `${"a".repeat(CATEGORY_SLUG_MAX_LENGTH - 1)}-tail`;
    const normalized = normalizeCategorySlug(input);

    expect(normalized).toHaveLength(CATEGORY_SLUG_MAX_LENGTH - 1);
    expect(normalized.endsWith("-")).toBe(false);
  });

  it("returns an empty string when no slug characters remain", () => {
    expect(normalizeCategorySlug("!!!")).toBe("");
  });
});

describe("isValidCategorySlug", () => {
  it("accepts lowercase kebab-case values", () => {
    expect(isValidCategorySlug("fresh-vegetables")).toBe(true);
    expect(isValidCategorySlug("dairy-eggs-2")).toBe(true);
    expect(isValidCategorySlug("a")).toBe(true);
  });

  it("rejects invalid values", () => {
    expect(isValidCategorySlug("")).toBe(false);
    expect(isValidCategorySlug("Fresh-Vegetables")).toBe(false);
    expect(isValidCategorySlug("fresh--vegetables")).toBe(false);
    expect(isValidCategorySlug("-fresh")).toBe(false);
    expect(isValidCategorySlug("fresh-")).toBe(false);
    expect(isValidCategorySlug("fresh vegetables")).toBe(false);
    expect(isValidCategorySlug("a".repeat(CATEGORY_SLUG_MAX_LENGTH + 1))).toBe(
      false,
    );
  });
});
