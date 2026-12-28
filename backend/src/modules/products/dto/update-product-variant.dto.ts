import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import { ApiPropertyOptional } from "@nestjs/swagger";

import {
  PRODUCT_PRICE_MAX,
  PRODUCT_QUANTITY_PATTERN,
  PRODUCT_SKU_PATTERN,
  PRODUCT_VARIANT_NAME_MAX_LENGTH,
  PRODUCT_VARIANT_SKU_MAX_LENGTH,
  PRODUCT_VARIANT_UNIT_LIST,
} from "../products.constants";
import type { ProductVariantUnit } from "../products.constants";
import { trimString } from "./product-transforms";

export class UpdateProductVariantDto {
  @ApiPropertyOptional({
    description: "Variant display name",
    maxLength: PRODUCT_VARIANT_NAME_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_VARIANT_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    description:
      "Unique uppercase SKU with hyphen-separated alphanumeric segments",
    maxLength: PRODUCT_VARIANT_SKU_MAX_LENGTH,
    pattern: PRODUCT_SKU_PATTERN.source,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_VARIANT_SKU_MAX_LENGTH)
  @Matches(PRODUCT_SKU_PATTERN, {
    message: "sku must contain uppercase letters, numbers, and single hyphens",
  })
  sku?: string;

  @ApiPropertyOptional({
    description: "Measurement unit",
    enum: PRODUCT_VARIANT_UNIT_LIST,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PRODUCT_VARIANT_UNIT_LIST)
  unit?: ProductVariantUnit;

  @ApiPropertyOptional({
    description:
      "Exact decimal quantity string with up to 3 fractional digits. Integer required for piece and pack units.",
    pattern: PRODUCT_QUANTITY_PATTERN.source,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @Matches(PRODUCT_QUANTITY_PATTERN, {
    message:
      "quantity must be a positive decimal string with up to 3 fractional digits",
  })
  quantity?: string;

  @ApiPropertyOptional({
    description: "Regular price in minor units (AED fils)",
    minimum: 1,
    maximum: PRODUCT_PRICE_MAX,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(1)
  @Max(PRODUCT_PRICE_MAX)
  regularPrice?: number;

  @ApiPropertyOptional({
    description:
      "Optional sale price in minor units (AED fils). Must be positive and lower than regularPrice. Send null to clear.",
    nullable: true,
    minimum: 1,
    maximum: PRODUCT_PRICE_MAX,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsInt()
  @Min(1)
  @Max(PRODUCT_PRICE_MAX)
  salePrice?: number | null;

  @ApiPropertyOptional({
    description: "Whether the variant is active",
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
