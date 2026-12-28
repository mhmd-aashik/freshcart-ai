import { ApiProperty } from "@nestjs/swagger";

import {
  AdminProductResponseDto,
  PublicProductResponseDto,
} from "./product-response.dto";

export class ProductPaginationDto {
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

export class PaginatedPublicProductsResponseDto {
  @ApiProperty({ type: [PublicProductResponseDto] })
  readonly items: PublicProductResponseDto[];

  @ApiProperty({ type: ProductPaginationDto })
  readonly pagination: ProductPaginationDto;

  constructor(
    items: PublicProductResponseDto[],
    page: number,
    limit: number,
    total: number,
  ) {
    this.items = items;
    this.pagination = new ProductPaginationDto(page, limit, total);
  }
}

export class PaginatedAdminProductsResponseDto {
  @ApiProperty({ type: [AdminProductResponseDto] })
  readonly items: AdminProductResponseDto[];

  @ApiProperty({ type: ProductPaginationDto })
  readonly pagination: ProductPaginationDto;

  constructor(
    items: AdminProductResponseDto[],
    page: number,
    limit: number,
    total: number,
  ) {
    this.items = items;
    this.pagination = new ProductPaginationDto(page, limit, total);
  }
}
