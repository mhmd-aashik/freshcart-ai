import { IsString, Matches, MaxLength } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

import {
  PRODUCT_SLUG_MAX_LENGTH,
  PRODUCT_SLUG_PATTERN,
} from "../products.constants";

export class ProductSlugParamDto {
  @ApiProperty({
    description: "Product slug",
    example: "vine-tomatoes",
    maxLength: PRODUCT_SLUG_MAX_LENGTH,
    pattern: PRODUCT_SLUG_PATTERN.source,
  })
  @IsString()
  @MaxLength(PRODUCT_SLUG_MAX_LENGTH)
  @Matches(PRODUCT_SLUG_PATTERN, {
    message: "slug must contain lowercase letters, numbers, and single hyphens",
  })
  slug!: string;
}
