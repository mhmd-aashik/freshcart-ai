import { ApiProperty } from "@nestjs/swagger";

import { CategoryResponseDto } from "./category-response.dto";

export class CategoryPaginationDto {
  @ApiProperty({ minimum: 1 })
  readonly page: number;

  @ApiProperty({ minimum: 1, maximum: 100 })
  readonly limit: number;

  @ApiProperty({ minimum: 0 })
  readonly total: number;

  @ApiProperty({ minimum: 0 })
  readonly totalPages: number;

  constructor(page: number, limit: number, total: number) {
    this.page = page;
    this.limit = limit;
    this.total = total;
    this.totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  }
}

export class PaginatedCategoriesResponseDto {
  @ApiProperty({ type: [CategoryResponseDto] })
  readonly items: CategoryResponseDto[];

  @ApiProperty({ type: CategoryPaginationDto })
  readonly pagination: CategoryPaginationDto;

  constructor(
    items: CategoryResponseDto[],
    page: number,
    limit: number,
    total: number,
  ) {
    this.items = items;
    this.pagination = new CategoryPaginationDto(page, limit, total);
  }
}
