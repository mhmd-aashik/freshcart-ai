import { PRODUCT_PRICE_MAX } from "./products.constants";

export function isValidPriceAmount(value: number): boolean {
  return Number.isInteger(value) && value > 0 && value <= PRODUCT_PRICE_MAX;
}

export function isValidPricePair(
  regularPrice: number,
  salePrice: number | null,
): boolean {
  if (!isValidPriceAmount(regularPrice)) {
    return false;
  }

  if (salePrice === null) {
    return true;
  }

  return isValidPriceAmount(salePrice) && salePrice < regularPrice;
}

export function resolveEffectivePrice(
  regularPrice: number,
  salePrice: number | null,
): number {
  return salePrice ?? regularPrice;
}
