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
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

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

export class CreateProductVariantDto {
  @ApiProperty({
    description: "Variant display name",
    example: "500 g pack",
    maxLength: PRODUCT_VARIANT_NAME_MAX_LENGTH,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_VARIANT_NAME_MAX_LENGTH)
  name!: string;

  @ApiProperty({
    description:
      "Unique uppercase SKU with hyphen-separated alphanumeric segments",
    example: "VEG-TOMATO-500G",
    maxLength: PRODUCT_VARIANT_SKU_MAX_LENGTH,
    pattern: PRODUCT_SKU_PATTERN.source,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_VARIANT_SKU_MAX_LENGTH)
  @Matches(PRODUCT_SKU_PATTERN, {
    message: "sku must contain uppercase letters, numbers, and single hyphens",
  })
  sku!: string;

  @ApiProperty({
    description: "Measurement unit",
    enum: PRODUCT_VARIANT_UNIT_LIST,
    example: "g",
  })
  @IsIn(PRODUCT_VARIANT_UNIT_LIST)
  unit!: ProductVariantUnit;

  @ApiProperty({
    description:
      "Exact decimal quantity string with up to 3 fractional digits. Integer required for piece and pack units.",
    example: "500.000",
    pattern: PRODUCT_QUANTITY_PATTERN.source,
  })
  @Transform(trimString)
  @IsString()
  @Matches(PRODUCT_QUANTITY_PATTERN, {
    message:
      "quantity must be a positive decimal string with up to 3 fractional digits",
  })
  quantity!: string;

  @ApiProperty({
    description: "Regular price in minor units (AED fils)",
    example: 1250,
    minimum: 1,
    maximum: PRODUCT_PRICE_MAX,
  })
  @IsInt()
  @Min(1)
  @Max(PRODUCT_PRICE_MAX)
  regularPrice!: number;

  @ApiPropertyOptional({
    description:
      "Optional sale price in minor units (AED fils). Must be positive and lower than regularPrice. Send null to clear on update.",
    nullable: true,
    example: 1050,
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
    default: true,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
