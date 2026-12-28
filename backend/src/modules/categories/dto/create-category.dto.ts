import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUrl,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_IMAGE_URL_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SLUG_MAX_LENGTH,
  CATEGORY_SLUG_PATTERN,
  CATEGORY_SORT_ORDER_MAX,
} from "../categories.constants";
import { trimString } from "./category-transforms";

export class CreateCategoryDto {
  @ApiProperty({
    description: "Category display name",
    example: "Vegetables",
    maxLength: CATEGORY_NAME_MAX_LENGTH,
  })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CATEGORY_NAME_MAX_LENGTH)
  name!: string;

  @ApiPropertyOptional({
    description:
      "URL-friendly lowercase slug. Generated from the name when omitted.",
    example: "vegetables",
    maxLength: CATEGORY_SLUG_MAX_LENGTH,
    pattern: CATEGORY_SLUG_PATTERN.source,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @MaxLength(CATEGORY_SLUG_MAX_LENGTH)
  @Matches(CATEGORY_SLUG_PATTERN, {
    message: "slug must contain lowercase letters, numbers, and single hyphens",
  })
  slug?: string;

  @ApiPropertyOptional({
    description: "Optional category description",
    nullable: true,
    maxLength: CATEGORY_DESCRIPTION_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(CATEGORY_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    description: "Optional HTTP or HTTPS image URL",
    nullable: true,
    example: "https://example.com/categories/vegetables.jpg",
    maxLength: CATEGORY_IMAGE_URL_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(CATEGORY_IMAGE_URL_MAX_LENGTH)
  @IsUrl({
    require_protocol: true,
    require_tld: false,
    protocols: ["http", "https"],
  })
  imageUrl?: string | null;

  @ApiPropertyOptional({
    description: "Optional parent category UUID (root when omitted or null)",
    format: "uuid",
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({
    description: "Whether the category is publicly visible",
    default: true,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: "Ordering value within the parent category",
    default: 0,
    minimum: 0,
    maximum: CATEGORY_SORT_ORDER_MAX,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(CATEGORY_SORT_ORDER_MAX)
  sortOrder?: number;
}
