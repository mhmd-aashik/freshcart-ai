import {
  CATEGORY_SLUG_MAX_LENGTH,
  CATEGORY_SLUG_PATTERN,
} from "./categories.constants";

export function normalizeCategorySlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['\u2019]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, CATEGORY_SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

export function isValidCategorySlug(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= CATEGORY_SLUG_MAX_LENGTH &&
    CATEGORY_SLUG_PATTERN.test(value)
  );
}
