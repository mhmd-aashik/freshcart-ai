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
import { ApiPropertyOptional } from "@nestjs/swagger";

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

export class UpdateProductDto {
  @ApiPropertyOptional({
    description: "Assigned category UUID",
    format: "uuid",
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    description: "Product display name",
    maxLength: PRODUCT_NAME_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    description:
      "URL-friendly lowercase slug. Updating name does not change slug unless supplied.",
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
    description: "Brand name. Send null to clear.",
    nullable: true,
    maxLength: PRODUCT_BRAND_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimNullableString)
  @IsString()
  @MaxLength(PRODUCT_BRAND_MAX_LENGTH)
  brand?: string | null;

  @ApiPropertyOptional({
    description: "Product description. Send null to clear.",
    nullable: true,
    maxLength: PRODUCT_DESCRIPTION_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimNullableString)
  @IsString()
  @MaxLength(PRODUCT_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    description:
      "Publication status. Setting active requires an active variant and available category.",
    enum: PRODUCT_STATUS_LIST,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PRODUCT_STATUS_LIST)
  status?: ProductStatus;

  @ApiPropertyOptional({
    description: "Whether the product is featured in listings",
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({
    description:
      "Replacement image collection. Omit to keep images unchanged; pass [] to remove all images.",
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
