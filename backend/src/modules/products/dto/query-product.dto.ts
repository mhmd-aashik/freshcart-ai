import { Transform, Type } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

import {
  DEFAULT_PRODUCT_SORT_DIRECTION,
  DEFAULT_PRODUCT_SORT_FIELD,
  PRODUCT_BRAND_MAX_LENGTH,
  PRODUCT_DEFAULT_LIMIT,
  PRODUCT_DEFAULT_PAGE,
  PRODUCT_MAX_LIMIT,
  PRODUCT_MAX_PAGE,
  PRODUCT_PRICE_MAX,
  PRODUCT_SEARCH_MAX_LENGTH,
  PRODUCT_SORT_DIRECTIONS,
  PRODUCT_SORT_FIELDS,
  PRODUCT_STATUS_LIST,
} from "../products.constants";
import type {
  ProductSortDirection,
  ProductSortField,
  ProductStatus,
} from "../products.constants";
import {
  toBoolean,
  trimOptionalString,
  trimString,
} from "./product-transforms";

export class PublicQueryProductDto {
  @ApiPropertyOptional({
    description: "Page number (1-based)",
    default: PRODUCT_DEFAULT_PAGE,
    minimum: 1,
    maximum: PRODUCT_MAX_PAGE,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PRODUCT_MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({
    description: "Page size",
    default: PRODUCT_DEFAULT_LIMIT,
    minimum: 1,
    maximum: PRODUCT_MAX_LIMIT,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PRODUCT_MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({
    description: "Case-insensitive product name search",
    maxLength: PRODUCT_SEARCH_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(PRODUCT_SEARCH_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({
    description: "Case-insensitive exact brand filter",
    maxLength: PRODUCT_BRAND_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(PRODUCT_BRAND_MAX_LENGTH)
  brand?: string;

  @ApiPropertyOptional({
    description:
      "Filter by category UUID. Matches products in the category and its direct child categories.",
    format: "uuid",
  })
  @IsOptional()
  @Transform(trimString)
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    description:
      "Minimum effective selling price in minor units (AED fils), inclusive. Matches products with at least one active variant in range.",
    minimum: 0,
    maximum: PRODUCT_PRICE_MAX,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(PRODUCT_PRICE_MAX)
  minPrice?: number;

  @ApiPropertyOptional({
    description:
      "Maximum effective selling price in minor units (AED fils), inclusive. Matches products with at least one active variant in range.",
    minimum: 0,
    maximum: PRODUCT_PRICE_MAX,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(PRODUCT_PRICE_MAX)
  maxPrice?: number;

  @ApiPropertyOptional({
    description: "Filter by featured products",
    type: Boolean,
  })
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({
    description:
      "Sort field. price sorts by the lowest active-variant effective selling price.",
    enum: PRODUCT_SORT_FIELDS,
    default: DEFAULT_PRODUCT_SORT_FIELD,
  })
  @IsOptional()
  @Transform(trimString)
  @IsIn(PRODUCT_SORT_FIELDS)
  sortBy?: ProductSortField;

  @ApiPropertyOptional({
    description: "Sort direction",
    enum: PRODUCT_SORT_DIRECTIONS,
    default: DEFAULT_PRODUCT_SORT_DIRECTION,
  })
  @IsOptional()
  @Transform(trimString)
  @IsIn(PRODUCT_SORT_DIRECTIONS)
  sortDirection?: ProductSortDirection;
}

export class AdminQueryProductDto extends PublicQueryProductDto {
  @ApiPropertyOptional({
    description: "Filter by product status (admin only)",
    enum: PRODUCT_STATUS_LIST,
  })
  @IsOptional()
  @Transform(trimString)
  @IsIn(PRODUCT_STATUS_LIST)
  status?: ProductStatus;
}
