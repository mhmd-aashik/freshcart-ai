import { Transform, Type } from "class-transformer";
import {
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
  CATEGORY_DEFAULT_LIMIT,
  CATEGORY_DEFAULT_PAGE,
  CATEGORY_MAX_LIMIT,
  CATEGORY_MAX_PAGE,
  CATEGORY_SEARCH_MAX_LENGTH,
  CATEGORY_SORT_DIRECTIONS,
  CATEGORY_SORT_FIELDS,
  DEFAULT_CATEGORY_SORT_DIRECTION,
  DEFAULT_CATEGORY_SORT_FIELD,
  type CategorySortDirection,
  type CategorySortField,
} from "../categories.constants";
import { trimOptionalString, trimString } from "./category-transforms";

export class QueryCategoryDto {
  @ApiPropertyOptional({
    description: "Page number (1-based)",
    default: CATEGORY_DEFAULT_PAGE,
    minimum: 1,
    maximum: CATEGORY_MAX_PAGE,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(CATEGORY_MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({
    description: "Page size",
    default: CATEGORY_DEFAULT_LIMIT,
    minimum: 1,
    maximum: CATEGORY_MAX_LIMIT,
    type: Number,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(CATEGORY_MAX_LIMIT)
  limit?: number;

  @ApiPropertyOptional({
    description: "Case-insensitive category name search",
    maxLength: CATEGORY_SEARCH_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(trimOptionalString)
  @IsString()
  @MaxLength(CATEGORY_SEARCH_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({
    description: "Filter by parent category UUID",
    format: "uuid",
  })
  @IsOptional()
  @Transform(trimString)
  @IsUUID()
  parentId?: string;

  @ApiPropertyOptional({
    description: "Sort field",
    enum: [...CATEGORY_SORT_FIELDS],
    default: DEFAULT_CATEGORY_SORT_FIELD,
  })
  @IsOptional()
  @Transform(trimString)
  @IsIn([...CATEGORY_SORT_FIELDS])
  sortBy?: CategorySortField;

  @ApiPropertyOptional({
    description: "Sort direction",
    enum: [...CATEGORY_SORT_DIRECTIONS],
    default: DEFAULT_CATEGORY_SORT_DIRECTION,
  })
  @IsOptional()
  @Transform(trimString)
  @IsIn([...CATEGORY_SORT_DIRECTIONS])
  sortDirection?: CategorySortDirection;
}
