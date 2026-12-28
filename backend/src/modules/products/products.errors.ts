const UNIQUE_VIOLATION_CODE = "23505";
const CHECK_VIOLATION_CODE = "23514";

export const PRODUCT_SLUG_UNIQUE_CONSTRAINT = "products_slug_unique";
export const PRODUCT_VARIANT_SKU_UNIQUE_CONSTRAINT =
  "product_variants_sku_unique";
export const PRODUCT_IMAGE_PRIMARY_UNIQUE_CONSTRAINT =
  "product_images_one_primary_idx";

function readProperty(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }

  return Object.getOwnPropertyDescriptor(value, key)?.value;
}

function matchesCode(
  error: unknown,
  expectedCode: string,
  expectedConstraint?: string,
): boolean {
  if (readProperty(error, "code") !== expectedCode) {
    return false;
  }

  const constraint = readProperty(error, "constraint");
  return (
    expectedConstraint === undefined ||
    typeof constraint !== "string" ||
    constraint === expectedConstraint
  );
}

/**
 * Drizzle wraps driver errors in DrizzleQueryError; the PostgreSQL SQLSTATE
 * code may sit on the error itself or on a nested cause.
 */
export function isUniqueViolation(
  error: unknown,
  expectedConstraint?: string,
): boolean {
  let current: unknown = error;
  const visited = new Set<unknown>();

  while (typeof current === "object" && current !== null) {
    if (visited.has(current)) {
      return false;
    }
    visited.add(current);
    if (matchesCode(current, UNIQUE_VIOLATION_CODE, expectedConstraint)) {
      return true;
    }
    current = readProperty(current, "cause");
  }

  return false;
}

export function isCheckViolation(error: unknown): boolean {
  let current: unknown = error;
  const visited = new Set<unknown>();

  while (typeof current === "object" && current !== null) {
    if (visited.has(current)) {
      return false;
    }
    visited.add(current);
    if (matchesCode(current, CHECK_VIOLATION_CODE)) {
      return true;
    }
    current = readProperty(current, "cause");
  }

  return false;
}
