import {
  PRODUCT_STATUS_VALUES,
  PRODUCT_VARIANT_UNIT_VALUES,
  type ProductStatus,
  type ProductVariantUnit,
} from "../../database/schema/products";

export { PRODUCT_STATUS_VALUES, PRODUCT_VARIANT_UNIT_VALUES };
export type { ProductStatus, ProductVariantUnit };

export const PRODUCT_NAME_MAX_LENGTH = 200;
export const PRODUCT_SLUG_MAX_LENGTH = 220;
export const PRODUCT_BRAND_MAX_LENGTH = 120;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 5000;
export const PRODUCT_SEARCH_MAX_LENGTH = 100;

export const PRODUCT_VARIANT_NAME_MAX_LENGTH = 120;
export const PRODUCT_VARIANT_SKU_MAX_LENGTH = 64;

export const PRODUCT_IMAGE_URL_MAX_LENGTH = 2048;
export const PRODUCT_IMAGE_ALT_MAX_LENGTH = 255;
export const PRODUCT_IMAGE_MAX_COUNT = 10;

export const PRODUCT_PRICE_MAX = 2_147_483_647;
export const PRODUCT_SORT_ORDER_MAX = 2_147_483_647;

export const PRODUCT_QUANTITY_MAX_MILLI_UNITS = 999_999_999_999;
export const PRODUCT_QUANTITY_PATTERN = /^(?:0|[1-9]\d{0,8})(?:\.\d{1,3})?$/;

export const PRODUCT_DEFAULT_PAGE = 1;
export const PRODUCT_DEFAULT_LIMIT = 20;
export const PRODUCT_MAX_LIMIT = 100;
export const PRODUCT_MAX_PAGE = 1_000_000;

export const PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PRODUCT_SKU_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;

export const PRODUCT_SORT_FIELDS = ["name", "createdAt", "price"] as const;

export type ProductSortField = (typeof PRODUCT_SORT_FIELDS)[number];

export const PRODUCT_SORT_DIRECTIONS = ["asc", "desc"] as const;

export type ProductSortDirection = (typeof PRODUCT_SORT_DIRECTIONS)[number];

export const DEFAULT_PRODUCT_SORT_FIELD: ProductSortField = "createdAt";
export const DEFAULT_PRODUCT_SORT_DIRECTION: ProductSortDirection = "desc";

export const PRODUCT_CURRENCY_CODE = "AED";
export const PRODUCT_CURRENCY_MAX_LENGTH = 3;

export const PRODUCT_ERROR_CODES = {
  notFound: "PRODUCT_NOT_FOUND",
  variantNotFound: "PRODUCT_VARIANT_NOT_FOUND",
  invalidCategory: "PRODUCT_INVALID_CATEGORY",
  categoryUnavailable: "PRODUCT_CATEGORY_UNAVAILABLE",
  invalidSlug: "PRODUCT_INVALID_SLUG",
  updateEmpty: "PRODUCT_UPDATE_EMPTY",
  variantUpdateEmpty: "PRODUCT_VARIANT_UPDATE_EMPTY",
  invalidPrice: "PRODUCT_INVALID_PRICE",
  invalidQuantity: "PRODUCT_INVALID_QUANTITY",
  invalidImages: "PRODUCT_INVALID_IMAGES",
  slugConflict: "PRODUCT_SLUG_CONFLICT",
  skuConflict: "PRODUCT_VARIANT_SKU_CONFLICT",
  activeVariantRequired: "PRODUCT_ACTIVE_VARIANT_REQUIRED",
  primaryImageConflict: "PRODUCT_IMAGE_PRIMARY_CONFLICT",
} as const;

export const PRODUCT_STATUS_LIST: readonly ProductStatus[] =
  PRODUCT_STATUS_VALUES;
export const PRODUCT_VARIANT_UNIT_LIST: readonly ProductVariantUnit[] =
  PRODUCT_VARIANT_UNIT_VALUES;
