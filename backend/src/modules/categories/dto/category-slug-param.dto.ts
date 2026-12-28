import { IsString, Matches, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

import {
  CATEGORY_SLUG_MAX_LENGTH,
  CATEGORY_SLUG_PATTERN,
} from "../categories.constants";

export class CategorySlugParamDto {
  @ApiProperty({
    description: "Category slug",
    example: "vegetables",
    maxLength: CATEGORY_SLUG_MAX_LENGTH,
    pattern: CATEGORY_SLUG_PATTERN.source,
  })
  @IsString()
  @MaxLength(CATEGORY_SLUG_MAX_LENGTH)
  @Matches(CATEGORY_SLUG_PATTERN, {
    message: "slug must contain lowercase letters, numbers, and single hyphens",
  })
  slug!: string;
}
