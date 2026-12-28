const UNIQUE_VIOLATION_CODE = "23505";

export const CATEGORY_SLUG_UNIQUE_CONSTRAINT = "categories_slug_unique";

function matchesCode(
  error: unknown,
  expectedConstraint: string | undefined,
): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const record = error as Record<string, unknown>;
  if (record["code"] !== UNIQUE_VIOLATION_CODE) {
    return false;
  }
  const constraint = record["constraint"];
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
    if (matchesCode(current, expectedConstraint)) {
      return true;
    }
    current = (current as Record<string, unknown>)["cause"];
  }

  return false;
}
