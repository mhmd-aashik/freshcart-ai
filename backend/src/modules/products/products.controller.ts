import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";

import { Public } from "../auth/decorators/public.decorator";
import { PaginatedPublicProductsResponseDto } from "./dto/paginated-products-response.dto";
import { ProductIdParamDto } from "./dto/product-id-param.dto";
import { ProductSlugParamDto } from "./dto/product-slug-param.dto";
import { PublicProductResponseDto } from "./dto/product-response.dto";
import { PublicQueryProductDto } from "./dto/query-product.dto";
import { ProductsService } from "./products.service";

@ApiTags("products")
@Public()
@Controller("products")
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: "List public products",
    description:
      "Returns active, non-deleted products under active categories with at least one active variant.",
  })
  @ApiOkResponse({
    description: "Paginated public product list",
    type: PaginatedPublicProductsResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Invalid pagination, search, brand, category, price, featured, or sorting parameters.",
  })
  listProducts(
    @Query() query: PublicQueryProductDto,
  ): Promise<PaginatedPublicProductsResponseDto> {
    return this.productsService.listPublic(query);
  }

  @Get("slug/:slug")
  @ApiOperation({ summary: "Get a public product by slug" })
  @ApiParam({
    name: "slug",
    description: "Product slug",
    example: "vine-tomatoes",
  })
  @ApiOkResponse({
    description: "Public product details",
    type: PublicProductResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid product slug." })
  @ApiNotFoundResponse({
    description: "Product was not found or is not publicly visible.",
  })
  getProductBySlug(
    @Param() params: ProductSlugParamDto,
  ): Promise<PublicProductResponseDto> {
    return this.productsService.getPublicBySlug(params.slug);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a public product by ID" })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Public product details",
    type: PublicProductResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid product UUID." })
  @ApiNotFoundResponse({
    description: "Product was not found or is not publicly visible.",
  })
  getProductById(
    @Param() params: ProductIdParamDto,
  ): Promise<PublicProductResponseDto> {
    return this.productsService.getPublicById(params.id);
  }
}
