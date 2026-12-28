import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import {
  PRODUCT_IMAGE_ALT_MAX_LENGTH,
  PRODUCT_IMAGE_URL_MAX_LENGTH,
  PRODUCT_SORT_ORDER_MAX,
} from "../products.constants";
import { trimNullableString, trimString } from "./product-transforms";

export class ProductImageInputDto {
  @ApiProperty({
    description: "HTTP or HTTPS image URL",
    example: "https://example.com/products/tomatoes.jpg",
    maxLength: PRODUCT_IMAGE_URL_MAX_LENGTH,
    format: "uri",
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(PRODUCT_IMAGE_URL_MAX_LENGTH)
  @IsUrl({
    require_protocol: true,
    require_tld: false,
    protocols: ["http", "https"],
  })
  url!: string;

  @ApiPropertyOptional({
    description: "Optional alternative text for accessibility",
    nullable: true,
    maxLength: PRODUCT_IMAGE_ALT_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimNullableString)
  @IsString()
  @MaxLength(PRODUCT_IMAGE_ALT_MAX_LENGTH)
  altText?: string | null;

  @ApiPropertyOptional({
    description: "Whether this is the primary product image (at most one)",
    default: false,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isPrimary?: boolean;

  @ApiPropertyOptional({
    description: "Image display order",
    minimum: 0,
    maximum: PRODUCT_SORT_ORDER_MAX,
    default: 0,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(PRODUCT_SORT_ORDER_MAX)
  sortOrder?: number;
}
