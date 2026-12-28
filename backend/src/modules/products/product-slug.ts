import {
  PRODUCT_SLUG_MAX_LENGTH,
  PRODUCT_SLUG_PATTERN,
} from "./products.constants";

export function normalizeProductSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['\u2019]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PRODUCT_SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

export function isValidProductSlug(value: string): boolean {
  return (
    value.length > 0 &&
    value.length <= PRODUCT_SLUG_MAX_LENGTH &&
    PRODUCT_SLUG_PATTERN.test(value)
  );
}
