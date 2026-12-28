export const CATEGORY_SLUG_MAX_LENGTH = 120;
export const CATEGORY_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Mirrors the backend category slug normalization so the create form can
 * preview and validate slugs generated from category names.
 */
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
