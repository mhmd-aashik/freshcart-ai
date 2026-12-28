import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { AUTH_COOKIE_AUTH_NAME } from "../auth/auth.constants";
import { Roles } from "../auth/decorators/roles.decorator";
import { CreateProductDto } from "./dto/create-product.dto";
import { CreateProductVariantDto } from "./dto/create-product-variant.dto";
import { PaginatedAdminProductsResponseDto } from "./dto/paginated-products-response.dto";
import { ProductIdParamDto } from "./dto/product-id-param.dto";
import {
  AdminProductResponseDto,
  AdminProductVariantResponseDto,
} from "./dto/product-response.dto";
import { ProductVariantParamDto } from "./dto/product-variant-param.dto";
import { AdminQueryProductDto } from "./dto/query-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { UpdateProductVariantDto } from "./dto/update-product-variant.dto";
import { ProductsService } from "./products.service";

@ApiTags("admin")
@ApiCookieAuth(AUTH_COOKIE_AUTH_NAME)
@Roles("admin")
@Controller("admin/products")
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @ApiOperation({
    summary: "List all non-deleted products (admin)",
    description:
      "Lists draft, active, and inactive products with their non-deleted variants and images.",
  })
  @ApiOkResponse({
    description: "Paginated admin product list",
    type: PaginatedAdminProductsResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Invalid pagination, search, brand, category, price, featured, status, or sorting parameters.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  listProducts(
    @Query() query: AdminQueryProductDto,
  ): Promise<PaginatedAdminProductsResponseDto> {
    return this.productsService.listAdmin(query);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a non-deleted product by ID (admin)" })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Admin product details",
    type: AdminProductResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid product UUID." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Product was not found or has been soft-deleted.",
  })
  getProductById(
    @Param() params: ProductIdParamDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.getAdminById(params.id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Create a product (admin)",
    description:
      "Creates a product with optional images. Publishing requires an active variant and is normally performed through a later update.",
  })
  @ApiCreatedResponse({
    description: "Product created",
    type: AdminProductResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Validation error, invalid category, invalid slug, or invalid images.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiConflictResponse({
    description:
      "Duplicate product slug, primary-image conflict, or active-variant publishing requirement.",
  })
  createProduct(
    @Body() createProductDto: CreateProductDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.create(createProductDto);
  }

  @Patch(":id")
  @ApiOperation({
    summary: "Update a product (admin)",
    description:
      "Partial product update. Supplying images replaces the full image collection; omitting images leaves them unchanged.",
  })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Product updated",
    type: AdminProductResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Validation error, empty update, invalid category, slug, or images.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Product was not found or has been soft-deleted.",
  })
  @ApiConflictResponse({
    description:
      "Duplicate product slug, primary-image conflict, or active-variant publishing requirement.",
  })
  updateProduct(
    @Param() params: ProductIdParamDto,
    @Body() updateProductDto: UpdateProductDto,
  ): Promise<AdminProductResponseDto> {
    return this.productsService.update(params.id, updateProductDto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Soft-delete a product (admin)",
    description:
      "Soft-deletes the product and all of its non-deleted variants. Images remain attached to the soft-deleted product.",
  })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiNoContentResponse({ description: "Product soft-deleted" })
  @ApiBadRequestResponse({ description: "Invalid product UUID." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Product was not found or already soft-deleted.",
  })
  async deleteProduct(@Param() params: ProductIdParamDto): Promise<void> {
    await this.productsService.softDelete(params.id);
  }

  @Post(":id/variants")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a product variant (admin)" })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiCreatedResponse({
    description: "Variant created",
    type: AdminProductVariantResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Validation error, invalid price, or invalid quantity/unit combination.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Product was not found or has been soft-deleted.",
  })
  @ApiConflictResponse({
    description: "A variant with this SKU already exists.",
  })
  createVariant(
    @Param() params: ProductIdParamDto,
    @Body() createVariantDto: CreateProductVariantDto,
  ): Promise<AdminProductVariantResponseDto> {
    return this.productsService.createVariant(params.id, createVariantDto);
  }

  @Patch(":id/variants/:variantId")
  @ApiOperation({
    summary: "Update a product variant (admin)",
    description:
      "Updates a variant owned by the specified product. The product may be unpublished before removing or deactivating its final active variant.",
  })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiParam({
    name: "variantId",
    description: "Variant UUID owned by the product",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Variant updated",
    type: AdminProductVariantResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Validation error, empty update, invalid price, or invalid quantity/unit combination.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description:
      "Product or variant was not found, the variant does not belong to the product, or the product is soft-deleted.",
  })
  @ApiConflictResponse({
    description:
      "A variant with this SKU already exists or the final active variant of an active product cannot be deactivated.",
  })
  updateVariant(
    @Param() params: ProductVariantParamDto,
    @Body() updateVariantDto: UpdateProductVariantDto,
  ): Promise<AdminProductVariantResponseDto> {
    return this.productsService.updateVariant(
      params.id,
      params.variantId,
      updateVariantDto,
    );
  }

  @Delete(":id/variants/:variantId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Soft-delete a product variant (admin)",
    description:
      "Soft-deletes a variant owned by the specified product. The final active variant of an active product cannot be deleted.",
  })
  @ApiParam({
    name: "id",
    description: "Product UUID",
    format: "uuid",
  })
  @ApiParam({
    name: "variantId",
    description: "Variant UUID owned by the product",
    format: "uuid",
  })
  @ApiNoContentResponse({ description: "Variant soft-deleted" })
  @ApiBadRequestResponse({ description: "Invalid UUID parameter." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description:
      "Product or variant was not found, the variant does not belong to the product, or the product is soft-deleted.",
  })
  @ApiConflictResponse({
    description:
      "The final active variant of an active product cannot be deleted.",
  })
  async deleteVariant(@Param() params: ProductVariantParamDto): Promise<void> {
    await this.productsService.softDeleteVariant(params.id, params.variantId);
  }
}
