import { ApiProperty } from "@nestjs/swagger";

import type { Category } from "../../../database/schema/categories";

export class CategoryResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty()
  readonly slug: string;

  @ApiProperty({ type: String, nullable: true })
  readonly description: string | null;

  @ApiProperty({ type: String, nullable: true, format: "uri" })
  readonly imageUrl: string | null;

  @ApiProperty({ type: String, nullable: true, format: "uuid" })
  readonly parentId: string | null;

  @ApiProperty()
  readonly isActive: boolean;

  @ApiProperty()
  readonly sortOrder: number;

  @ApiProperty({ type: String, format: "date-time" })
  readonly createdAt: Date;

  @ApiProperty({ type: String, format: "date-time" })
  readonly updatedAt: Date;

  constructor(category: Category) {
    this.id = category.id;
    this.name = category.name;
    this.slug = category.slug;
    this.description = category.description;
    this.imageUrl = category.imageUrl;
    this.parentId = category.parentId;
    this.isActive = category.isActive;
    this.sortOrder = category.sortOrder;
    this.createdAt = category.createdAt;
    this.updatedAt = category.updatedAt;
  }
}
