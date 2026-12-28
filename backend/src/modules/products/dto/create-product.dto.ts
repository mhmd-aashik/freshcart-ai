import { Type, Transform } from "class-transformer";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import {
  PRODUCT_BRAND_MAX_LENGTH,
  PRODUCT_DESCRIPTION_MAX_LENGTH,
  PRODUCT_IMAGE_MAX_COUNT,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_SLUG_MAX_LENGTH,
  PRODUCT_SLUG_PATTERN,
  PRODUCT_STATUS_LIST,
} from "../products.constants";
import type { ProductStatus } from "../products.constants";
import { ProductImageInputDto } from "./product-image.dto";
import { trimNullableString, trimString } from "./product-transforms";

export class CreateProductDto {
  @ApiProperty({
    description: "Assigned category UUID",
    format: "uuid",
  })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({
    description: "Product display name",
    example: "Vine Tomatoes",
    maxLength: PRODUCT_NAME_MAX_LENGTH,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_NAME_MAX_LENGTH)
  name!: string;

  @ApiPropertyOptional({
    description:
      "URL-friendly lowercase slug. Generated from the name when omitted.",
    example: "vine-tomatoes",
    maxLength: PRODUCT_SLUG_MAX_LENGTH,
    pattern: PRODUCT_SLUG_PATTERN.source,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @MaxLength(PRODUCT_SLUG_MAX_LENGTH)
  @Matches(PRODUCT_SLUG_PATTERN, {
    message: "slug must contain lowercase letters, numbers, and single hyphens",
  })
  slug?: string;

  @ApiPropertyOptional({
    description: "Optional brand name",
    nullable: true,
    maxLength: PRODUCT_BRAND_MAX_LENGTH,
    example: "FreshFarm",
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimNullableString)
  @IsString()
  @MaxLength(PRODUCT_BRAND_MAX_LENGTH)
  brand?: string | null;

  @ApiPropertyOptional({
    description: "Optional product description",
    nullable: true,
    maxLength: PRODUCT_DESCRIPTION_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimNullableString)
  @IsString()
  @MaxLength(PRODUCT_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    description: "Publication status",
    enum: PRODUCT_STATUS_LIST,
    default: "draft",
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PRODUCT_STATUS_LIST)
  status?: ProductStatus;

  @ApiPropertyOptional({
    description: "Whether the product is featured in listings",
    default: false,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({
    description:
      "Product images. When provided on create, these images are inserted atomically.",
    type: [ProductImageInputDto],
    maxItems: PRODUCT_IMAGE_MAX_COUNT,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @ArrayMaxSize(PRODUCT_IMAGE_MAX_COUNT)
  @ValidateNested({ each: true })
  @Type(() => ProductImageInputDto)
  images?: ProductImageInputDto[];
}
