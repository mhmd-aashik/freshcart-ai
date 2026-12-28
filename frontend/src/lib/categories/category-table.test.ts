import { describe, expect, it } from "vitest";

import { MOCK_CATEGORIES } from "@/lib/categories/mock-categories";

import {
  filterCategories,
  formatCategoryDate,
  getActiveChildren,
  getAssignableParentOptions,
  getCategoryNameMap,
  getCategorySummary,
  getNonDeletedChildren,
  getParentFilterOptions,
  getVisibleCategories,
  hasNonDeletedChildren,
  isSlugTaken,
  paginateCategories,
  sortCategories,
} from "./category-table";

const findCategory = (slug: string) => {
  const category = MOCK_CATEGORIES.find((item) => item.slug === slug);

  if (!category) {
    throw new Error(`Missing mock category: ${slug}`);
  }

  return category;
};

describe("category dataset helpers", () => {
  it("excludes soft-deleted categories from visible results and summaries", () => {
    const visible = getVisibleCategories(MOCK_CATEGORIES);

    expect(visible).toHaveLength(25);
    expect(visible.some((item) => item.deletedAt !== null)).toBe(false);
    expect(getCategorySummary(MOCK_CATEGORIES)).toEqual({
      total: 25,
      active: 20,
      inactive: 5,
    });
  });

  it("filters by name, status, and parent category", () => {
    expect(
      filterCategories(MOCK_CATEGORIES, {
        search: "CITRUS",
        status: "all",
        parentId: "all",
      }).map((item) => item.name),
    ).toEqual(["Citrus Fruits"]);

    expect(
      filterCategories(MOCK_CATEGORIES, {
        search: "",
        status: "inactive",
        parentId: "all",
      }),
    ).toHaveLength(5);

    expect(
      filterCategories(MOCK_CATEGORIES, {
        search: "",
        status: "all",
        parentId: findCategory("vegetables").id,
      }).map((item) => item.name),
    ).toEqual(["Leafy Greens", "Root Vegetables", "Tomatoes & Peppers"]);
  });

  it("sorts by name, sort order, and creation date in both directions", () => {
    const visible = getVisibleCategories(MOCK_CATEGORIES);
    const byNameAsc = sortCategories(visible, {
      sortBy: "name",
      sortDirection: "asc",
    });
    const byNameDesc = sortCategories(visible, {
      sortBy: "name",
      sortDirection: "desc",
    });
    const bySortOrder = sortCategories(visible, {
      sortBy: "sortOrder",
      sortDirection: "asc",
    });
    const byCreatedDesc = sortCategories(visible, {
      sortBy: "createdAt",
      sortDirection: "desc",
    });

    expect(byNameAsc[0]?.name).toBe("Bakery");
    expect(byNameDesc[0]?.name).toBe("Yogurt");
    expect(bySortOrder[0]?.name).toBe("Vegetables");
    expect(bySortOrder.at(-1)?.name).toBe("Household");
    expect(byCreatedDesc[0]?.name).toBe("Chips & Crisps");
  });

  it("paginates, clamps page indexes, and reports ranges", () => {
    const visible = getVisibleCategories(MOCK_CATEGORIES);
    const firstPage = paginateCategories(visible, {
      pageIndex: 0,
      pageSize: 10,
    });
    const thirdPage = paginateCategories(visible, {
      pageIndex: 2,
      pageSize: 10,
    });
    const clampedPage = paginateCategories(visible, {
      pageIndex: 99,
      pageSize: 10,
    });
    const emptyPage = paginateCategories([], {
      pageIndex: 0,
      pageSize: 10,
    });

    expect(firstPage).toMatchObject({
      pageCount: 3,
      pageIndex: 0,
      startIndex: 1,
      endIndex: 10,
      total: 25,
    });
    expect(firstPage.items).toHaveLength(10);
    expect(thirdPage).toMatchObject({
      pageIndex: 2,
      startIndex: 21,
      endIndex: 25,
    });
    expect(thirdPage.items).toHaveLength(5);
    expect(clampedPage.pageIndex).toBe(2);
    expect(emptyPage).toMatchObject({
      items: [],
      pageCount: 0,
      pageIndex: 0,
      startIndex: 0,
      endIndex: 0,
      total: 0,
    });
  });
});

describe("category parent and slug rules", () => {
  it("builds parent filter and assignment options", () => {
    const filterOptions = getParentFilterOptions(MOCK_CATEGORIES);
    const assignable = getAssignableParentOptions(
      MOCK_CATEGORIES,
      findCategory("vegetables"),
    );

    expect(filterOptions).toHaveLength(8);
    expect(filterOptions.at(-1)?.slug).toBe("household");
    expect(assignable.map((item) => item.slug)).not.toContain("vegetables");
    expect(assignable.map((item) => item.slug)).not.toContain("household");
  });

  it("counts non-deleted and active children separately", () => {
    expect(
      getNonDeletedChildren(MOCK_CATEGORIES, findCategory("dairy-eggs").id).map(
        (item) => item.slug,
      ),
    ).toEqual(["milk-cream", "cheese", "yogurt"]);
    expect(
      getActiveChildren(MOCK_CATEGORIES, findCategory("dairy-eggs").id).map(
        (item) => item.slug,
      ),
    ).toEqual(["milk-cream", "cheese"]);
    expect(
      hasNonDeletedChildren(MOCK_CATEGORIES, findCategory("dairy-eggs").id),
    ).toBe(true);
  });

  it("reserves slugs of soft-deleted categories and respects exclusions", () => {
    expect(isSlugTaken(MOCK_CATEGORIES, "seasonal-bundles")).toBe(true);
    expect(isSlugTaken(MOCK_CATEGORIES, "Vegetables")).toBe(true);
    expect(
      isSlugTaken(MOCK_CATEGORIES, "vegetables", findCategory("vegetables").id),
    ).toBe(false);
    expect(isSlugTaken(MOCK_CATEGORIES, "brand-new")).toBe(false);
  });

  it("builds name maps and formats dates consistently", () => {
    const nameMap = getCategoryNameMap(MOCK_CATEGORIES);

    expect(nameMap.get(findCategory("leafy-greens").id)).toBe("Leafy Greens");
    expect(formatCategoryDate("2026-01-10T09:00:00.000Z")).toBe("Jan 10, 2026");
    expect(formatCategoryDate("not-a-date")).toBe("—");
  });
});
