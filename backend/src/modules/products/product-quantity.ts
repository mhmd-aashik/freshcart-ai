import {
  PRODUCT_QUANTITY_MAX_MILLI_UNITS,
  PRODUCT_QUANTITY_PATTERN,
} from "./products.constants";
import type { ProductVariantUnit } from "./products.constants";

const INTEGER_UNITS: readonly ProductVariantUnit[] = ["piece", "pack"];

/**
 * Parses a decimal quantity string into exact thousandths without floating
 * point arithmetic.
 */
export function parseQuantityToMilliUnits(value: string): number | null {
  const trimmed = value.trim();

  if (!PRODUCT_QUANTITY_PATTERN.test(trimmed)) {
    return null;
  }

  const [wholePart = "0", fractionPart = ""] = trimmed.split(".");
  const whole = Number(wholePart);

  if (!Number.isSafeInteger(whole)) {
    return null;
  }

  const milliPart = Number(fractionPart.padEnd(3, "0"));

  if (!Number.isSafeInteger(milliPart)) {
    return null;
  }

  const total = whole * 1000 + milliPart;

  if (
    !Number.isSafeInteger(total) ||
    total > PRODUCT_QUANTITY_MAX_MILLI_UNITS
  ) {
    return null;
  }

  return total;
}

export function formatQuantityFromMilliUnits(milliUnits: number): string {
  const whole = Math.floor(milliUnits / 1000);
  const fraction = String(milliUnits % 1000).padStart(3, "0");
  return `${whole}.${fraction}`;
}

export function isValidQuantityForUnit(
  quantity: string,
  unit: ProductVariantUnit,
): boolean {
  const milliUnits = parseQuantityToMilliUnits(quantity);

  if (milliUnits === null || milliUnits <= 0) {
    return false;
  }

  if (INTEGER_UNITS.includes(unit)) {
    return milliUnits % 1000 === 0;
  }

  return true;
}

export function normalizeQuantity(quantity: string): string | null {
  const milliUnits = parseQuantityToMilliUnits(quantity);
  return milliUnits === null ? null : formatQuantityFromMilliUnits(milliUnits);
}
