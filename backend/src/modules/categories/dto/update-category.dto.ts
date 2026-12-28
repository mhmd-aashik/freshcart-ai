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
import { ApiPropertyOptional } from "@nestjs/swagger";

import {
  CATEGORY_DESCRIPTION_MAX_LENGTH,
  CATEGORY_IMAGE_URL_MAX_LENGTH,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SLUG_MAX_LENGTH,
  CATEGORY_SLUG_PATTERN,
  CATEGORY_SORT_ORDER_MAX,
} from "../categories.constants";
import { trimString } from "./category-transforms";

export class UpdateCategoryDto {
  @ApiPropertyOptional({
    description: "Category display name",
    example: "Fresh Vegetables",
    maxLength: CATEGORY_NAME_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(CATEGORY_NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    description: "URL-friendly lowercase slug",
    example: "fresh-vegetables",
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
    description: "Category description. Send null to clear.",
    nullable: true,
    maxLength: CATEGORY_DESCRIPTION_MAX_LENGTH,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @Transform(trimString)
  @IsString()
  @MaxLength(CATEGORY_DESCRIPTION_MAX_LENGTH)
  description?: string | null;

  @ApiPropertyOptional({
    description: "HTTP or HTTPS image URL. Send null to clear.",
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
    description: "Parent category UUID. Send null to move to root.",
    format: "uuid",
    nullable: true,
  })
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsUUID()
  parentId?: string | null;

  @ApiPropertyOptional({
    description: "Whether the category is publicly visible",
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    description: "Ordering value within the parent category",
    minimum: 0,
    maximum: CATEGORY_SORT_ORDER_MAX,
  })
  @ValidateIf((_object, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(CATEGORY_SORT_ORDER_MAX)
  sortOrder?: number;
}
