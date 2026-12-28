import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import type {
  ProductImage,
  ProductVariant,
  ProductVariantUnit,
} from "../../database/schema/products";
import {
  CategoriesService,
  type CategoryWithParentState,
} from "../categories/categories.service";
import type { CreateProductDto } from "./dto/create-product.dto";
import type { CreateProductVariantDto } from "./dto/create-product-variant.dto";
import type { ProductImageInputDto } from "./dto/product-image.dto";
import type {
  AdminQueryProductDto,
  PublicQueryProductDto,
} from "./dto/query-product.dto";
import {
  AdminProductResponseDto,
  AdminProductVariantResponseDto,
  PublicProductResponseDto,
} from "./dto/product-response.dto";
import {
  PaginatedAdminProductsResponseDto,
  PaginatedPublicProductsResponseDto,
} from "./dto/paginated-products-response.dto";
import type { UpdateProductDto } from "./dto/update-product.dto";
import type { UpdateProductVariantDto } from "./dto/update-product-variant.dto";
import { isValidProductSlug, normalizeProductSlug } from "./product-slug";
import { isValidPricePair } from "./product-pricing";
import { isValidQuantityForUnit, normalizeQuantity } from "./product-quantity";
import {
  PRODUCT_DEFAULT_LIMIT,
  PRODUCT_DEFAULT_PAGE,
  DEFAULT_PRODUCT_SORT_DIRECTION,
  DEFAULT_PRODUCT_SORT_FIELD,
  PRODUCT_CURRENCY_CODE,
  PRODUCT_ERROR_CODES,
  PRODUCT_IMAGE_MAX_COUNT,
  PRODUCT_MAX_LIMIT,
  type ProductSortDirection,
  type ProductSortField,
} from "./products.constants";
import {
  PRODUCT_IMAGE_PRIMARY_UNIQUE_CONSTRAINT,
  PRODUCT_SLUG_UNIQUE_CONSTRAINT,
  PRODUCT_VARIANT_SKU_UNIQUE_CONSTRAINT,
  isCheckViolation,
  isUniqueViolation,
} from "./products.errors";
import {
  ProductsRepository,
  type ProductImageCreateData,
  type ProductUpdateChanges,
  type ProductVariantUpdateChanges,
} from "./products.repository";

type ListPagination = {
  page: number;
  limit: number;
  sortBy: ProductSortField;
  sortDirection: ProductSortDirection;
};

function groupVariantsByProduct(
  variants: readonly ProductVariant[],
): Map<string, ProductVariant[]> {
  const grouped = new Map<string, ProductVariant[]>();

  for (const variant of variants) {
    const existing = grouped.get(variant.productId);
    if (existing) {
      existing.push(variant);
    } else {
      grouped.set(variant.productId, [variant]);
    }
  }

  return grouped;
}

function groupImagesByProduct(
  images: readonly ProductImage[],
): Map<string, ProductImage[]> {
  const grouped = new Map<string, ProductImage[]>();

  for (const image of images) {
    const existing = grouped.get(image.productId);
    if (existing) {
      existing.push(image);
    } else {
      grouped.set(image.productId, [image]);
    }
  }

  return grouped;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly categoriesService: CategoriesService,
  ) {}

  async listPublic(
    query: PublicQueryProductDto,
  ): Promise<PaginatedPublicProductsResponseDto> {
    const pagination = this.resolveListPagination(query);
    const availableCategoryIds =
      await this.categoriesService.getPubliclyVisibleCategoryIds();
    const categoryIds = query.categoryId
      ? await this.categoriesService.getCategorySubtreeIds(query.categoryId)
      : undefined;

    const result = await this.productsRepository.listProducts(
      {
        ...pagination,
        search: query.search,
        brand: query.brand,
        categoryIds,
        availableCategoryIds,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        featured: query.featured,
      },
      { publicOnly: true },
    );

    const productIds = result.items.map((product) => product.id);
    const [variants, images] = await Promise.all([
      this.productsRepository.findVariantsByProductIds(productIds, {
        publicOnly: true,
      }),
      this.productsRepository.findImagesByProductIds(productIds),
    ]);
    const variantsByProduct = groupVariantsByProduct(variants);
    const imagesByProduct = groupImagesByProduct(images);

    const items = result.items.map(
      (product) =>
        new PublicProductResponseDto(
          product,
          variantsByProduct.get(product.id) ?? [],
          imagesByProduct.get(product.id) ?? [],
        ),
    );

    return new PaginatedPublicProductsResponseDto(
      items,
      pagination.page,
      pagination.limit,
      result.total,
    );
  }

  async listAdmin(
    query: AdminQueryProductDto,
  ): Promise<PaginatedAdminProductsResponseDto> {
    const pagination = this.resolveListPagination(query);
    const categoryIds = query.categoryId
      ? await this.categoriesService.getCategorySubtreeIds(query.categoryId)
      : undefined;

    const result = await this.productsRepository.listProducts(
      {
        ...pagination,
        search: query.search,
        brand: query.brand,
        categoryIds,
        minPrice: query.minPrice,
        maxPrice: query.maxPrice,
        featured: query.featured,
        status: query.status,
      },
      { publicOnly: false },
    );

    const productIds = result.items.map((product) => product.id);
    const [variants, images] = await Promise.all([
      this.productsRepository.findVariantsByProductIds(productIds, {
        publicOnly: false,
      }),
      this.productsRepository.findImagesByProductIds(productIds),
    ]);
    const variantsByProduct = groupVariantsByProduct(variants);
    const imagesByProduct = groupImagesByProduct(images);

    const items = result.items.map(
      (product) =>
        new AdminProductResponseDto(
          product,
          variantsByProduct.get(product.id) ?? [],
          imagesByProduct.get(product.id) ?? [],
        ),
    );

    return new PaginatedAdminProductsResponseDto(
      items,
      pagination.page,
      pagination.limit,
      result.total,
    );
  }

  async getPublicById(id: string): Promise<PublicProductResponseDto> {
    const availableCategoryIds =
      await this.categoriesService.getPubliclyVisibleCategoryIds();
    const product = await this.productsRepository.findPublicProductById(
      id,
      availableCategoryIds,
    );

    if (!product) {
      throw this.productNotFound();
    }

    const [variants, images] = await Promise.all([
      this.productsRepository.findVariantsByProductIds([id], {
        publicOnly: true,
      }),
      this.productsRepository.findImagesByProductIds([id]),
    ]);

    return new PublicProductResponseDto(product, variants, images);
  }

  async getPublicBySlug(slug: string): Promise<PublicProductResponseDto> {
    const availableCategoryIds =
      await this.categoriesService.getPubliclyVisibleCategoryIds();
    const product = await this.productsRepository.findPublicProductBySlug(
      slug,
      availableCategoryIds,
    );

    if (!product) {
      throw this.productNotFound();
    }

    const [variants, images] = await Promise.all([
      this.productsRepository.findVariantsByProductIds([product.id], {
        publicOnly: true,
      }),
      this.productsRepository.findImagesByProductIds([product.id]),
    ]);

    return new PublicProductResponseDto(product, variants, images);
  }

  async getAdminById(id: string): Promise<AdminProductResponseDto> {
    const product = await this.productsRepository.findAdminProductById(id);

    if (!product) {
      throw this.productNotFound();
    }

    const [variants, images] = await Promise.all([
      this.productsRepository.findVariantsByProductIds([id], {
        publicOnly: false,
      }),
      this.productsRepository.findImagesByProductIds([id]),
    ]);

    return new AdminProductResponseDto(product, variants, images);
  }

  async create(dto: CreateProductDto): Promise<AdminProductResponseDto> {
    const name = this.normalizeRequiredName(dto.name);
    const slug = this.resolveSlug(dto.slug, name);
    const status = dto.status ?? "draft";
    const images = this.normalizeImages(dto.images ?? []) ?? [];
    const categoryState = await this.categoriesService.getProductCategoryState(
      dto.categoryId,
    );

    this.assertCategoryAssignable(categoryState);

    if (status === "active") {
      this.assertCategoryPublishable(categoryState);
      throw this.activeVariantRequired(
        "A product must have at least one active variant before publishing",
      );
    }

    try {
      const result = await this.productsRepository.withTransaction(
        async (repository) => {
          const product = await repository.createProduct({
            categoryId: dto.categoryId,
            name,
            slug,
            brand: this.normalizeNullableText(dto.brand),
            description: this.normalizeNullableText(dto.description),
            status,
            isFeatured: dto.isFeatured ?? false,
            currency: PRODUCT_CURRENCY_CODE,
          });
          const insertedImages = await repository.insertImages(
            product.id,
            images,
          );
          return { product, images: insertedImages };
        },
      );

      return new AdminProductResponseDto(result.product, [], result.images);
    } catch (error: unknown) {
      throw this.mapProductWriteError(error);
    }
  }

  async update(
    id: string,
    dto: UpdateProductDto,
  ): Promise<AdminProductResponseDto> {
    if (!this.hasProductUpdateFields(dto)) {
      throw this.updateEmpty();
    }

    const normalizedName =
      dto.name !== undefined ? this.normalizeRequiredName(dto.name) : undefined;
    const normalizedSlug =
      dto.slug !== undefined ? this.resolveSlug(dto.slug, "") : undefined;
    const normalizedImages = this.normalizeImages(dto.images);

    try {
      return await this.productsRepository.withTransaction(
        async (repository) => {
          const product = await repository.lockProductById(id);

          if (!product || product.deletedAt !== null) {
            throw this.productNotFound();
          }

          const effectiveCategoryId = dto.categoryId ?? product.categoryId;
          const effectiveStatus = dto.status ?? product.status;

          if (dto.categoryId !== undefined) {
            const state =
              await this.categoriesService.getProductCategoryState(
                effectiveCategoryId,
              );
            this.assertCategoryAssignable(state);
            if (effectiveStatus === "active") {
              this.assertCategoryPublishable(state);
            }
          } else if (effectiveStatus === "active") {
            const state =
              await this.categoriesService.getProductCategoryState(
                effectiveCategoryId,
              );
            this.assertCategoryPublishable(state);
          }

          if (effectiveStatus === "active") {
            const activeVariantCount = await repository.countActiveVariants(id);
            if (activeVariantCount === 0) {
              throw this.activeVariantRequired(
                "A product must have at least one active variant before publishing",
              );
            }
          }

          const changes: ProductUpdateChanges = { updatedAt: new Date() };

          if (dto.categoryId !== undefined) {
            changes.categoryId = dto.categoryId;
          }
          if (normalizedName !== undefined) {
            changes.name = normalizedName;
          }
          if (normalizedSlug !== undefined) {
            changes.slug = normalizedSlug;
          }
          if (dto.brand !== undefined) {
            changes.brand = this.normalizeNullableText(dto.brand);
          }
          if (dto.description !== undefined) {
            changes.description = this.normalizeNullableText(dto.description);
          }
          if (dto.status !== undefined) {
            changes.status = dto.status;
          }
          if (dto.isFeatured !== undefined) {
            changes.isFeatured = dto.isFeatured;
          }

          const updated = await repository.updateProduct(id, changes);

          if (!updated) {
            throw this.productNotFound();
          }

          let images: ProductImage[];

          if (normalizedImages !== undefined) {
            await repository.deleteImagesByProductId(id);
            images = await repository.insertImages(id, normalizedImages);
          } else {
            images = await repository.findImagesByProductIds([id]);
          }

          const variants = await repository.findVariantsByProductIds([id], {
            publicOnly: false,
          });

          return new AdminProductResponseDto(updated, variants, images);
        },
      );
    } catch (error: unknown) {
      throw this.mapProductWriteError(error);
    }
  }

  async softDelete(id: string): Promise<void> {
    await this.productsRepository.withTransaction(async (repository) => {
      const product = await repository.lockProductById(id);

      if (!product || product.deletedAt !== null) {
        throw this.productNotFound();
      }

      const now = new Date();
      const deleted = await repository.softDeleteProduct(id, now);

      if (!deleted) {
        throw this.productNotFound();
      }

      await repository.softDeleteVariantsByProductId(id, now);
    });
  }

  async createVariant(
    productId: string,
    dto: CreateProductVariantDto,
  ): Promise<AdminProductVariantResponseDto> {
    const normalized = this.normalizeVariantCreate(dto);

    try {
      return await this.productsRepository.withTransaction(
        async (repository) => {
          const product = await repository.lockProductById(productId);

          if (!product || product.deletedAt !== null) {
            throw this.productNotFound();
          }

          const created = await repository.createVariant({
            productId,
            ...normalized,
          });

          return new AdminProductVariantResponseDto(created);
        },
      );
    } catch (error: unknown) {
      throw this.mapVariantWriteError(error);
    }
  }

  async updateVariant(
    productId: string,
    variantId: string,
    dto: UpdateProductVariantDto,
  ): Promise<AdminProductVariantResponseDto> {
    if (!this.hasVariantUpdateFields(dto)) {
      throw this.variantUpdateEmpty();
    }

    const normalizedName =
      dto.name !== undefined
        ? this.normalizeRequiredVariantName(dto.name)
        : undefined;

    try {
      return await this.productsRepository.withTransaction(
        async (repository) => {
          const product = await repository.lockProductById(productId);

          if (!product || product.deletedAt !== null) {
            throw this.productNotFound();
          }

          const variant = await repository.findVariantForUpdate(
            productId,
            variantId,
          );

          if (!variant) {
            throw this.variantNotFound();
          }

          const finalUnit: ProductVariantUnit = dto.unit ?? variant.unit;
          const finalQuantity =
            dto.quantity !== undefined
              ? this.normalizeQuantityOrThrow(dto.quantity, finalUnit)
              : variant.quantity;

          if (
            (dto.quantity !== undefined || dto.unit !== undefined) &&
            !isValidQuantityForUnit(finalQuantity, finalUnit)
          ) {
            throw this.invalidQuantity();
          }

          const finalRegularPrice = dto.regularPrice ?? variant.regularPrice;
          const finalSalePrice =
            dto.salePrice !== undefined ? dto.salePrice : variant.salePrice;

          if (!isValidPricePair(finalRegularPrice, finalSalePrice)) {
            throw this.invalidPrice();
          }

          const finalIsActive = dto.isActive ?? variant.isActive;

          if (
            !finalIsActive &&
            variant.isActive &&
            product.status === "active"
          ) {
            const activeVariantCount =
              await repository.countActiveVariants(productId);
            if (activeVariantCount <= 1) {
              throw this.activeVariantRequired(
                "Deactivate the product before removing or deactivating its final active variant",
              );
            }
          }

          const changes: ProductVariantUpdateChanges = {
            updatedAt: new Date(),
          };

          if (dto.name !== undefined && normalizedName !== undefined) {
            changes.name = normalizedName;
          }
          if (dto.sku !== undefined) {
            changes.sku = dto.sku.trim();
          }
          if (dto.unit !== undefined) {
            changes.unit = dto.unit;
          }
          if (dto.quantity !== undefined) {
            changes.quantity = finalQuantity;
          }
          if (dto.regularPrice !== undefined) {
            changes.regularPrice = finalRegularPrice;
          }
          if (dto.salePrice !== undefined) {
            changes.salePrice = finalSalePrice;
          }
          if (dto.isActive !== undefined) {
            changes.isActive = finalIsActive;
          }

          const updated = await repository.updateVariant(
            productId,
            variantId,
            changes,
          );

          if (!updated) {
            throw this.variantNotFound();
          }

          return new AdminProductVariantResponseDto(updated);
        },
      );
    } catch (error: unknown) {
      throw this.mapVariantWriteError(error);
    }
  }

  async softDeleteVariant(productId: string, variantId: string): Promise<void> {
    await this.productsRepository.withTransaction(async (repository) => {
      const product = await repository.lockProductById(productId);

      if (!product || product.deletedAt !== null) {
        throw this.productNotFound();
      }

      const variant = await repository.findVariantForUpdate(
        productId,
        variantId,
      );

      if (!variant) {
        throw this.variantNotFound();
      }

      if (product.status === "active" && variant.isActive) {
        const activeVariantCount =
          await repository.countActiveVariants(productId);
        if (activeVariantCount <= 1) {
          throw this.activeVariantRequired(
            "Deactivate the product before deleting its final active variant",
          );
        }
      }

      const deleted = await repository.softDeleteVariant(
        productId,
        variantId,
        new Date(),
      );

      if (!deleted) {
        throw this.variantNotFound();
      }
    });
  }

  private resolveListPagination(query: PublicQueryProductDto): ListPagination {
    const page = query.page ?? PRODUCT_DEFAULT_PAGE;
    const limit = query.limit ?? PRODUCT_DEFAULT_LIMIT;
    const sortBy = query.sortBy ?? DEFAULT_PRODUCT_SORT_FIELD;
    const sortDirection = query.sortDirection ?? DEFAULT_PRODUCT_SORT_DIRECTION;

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Validation failed",
        details: [
          {
            field: "minPrice",
            message: "minPrice must be less than or equal to maxPrice",
          },
        ],
      });
    }

    return {
      page: Math.min(page, 1_000_000),
      limit: Math.min(limit, PRODUCT_MAX_LIMIT),
      sortBy,
      sortDirection,
    };
  }

  private normalizeRequiredName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Product name cannot be empty",
      });
    }
    return trimmed;
  }

  private normalizeRequiredVariantName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Variant name cannot be empty",
      });
    }
    return trimmed;
  }

  private normalizeNullableText(
    value: string | null | undefined,
  ): string | null {
    if (value === null || value === undefined) {
      return null;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  private resolveSlug(explicitSlug: string | undefined, name: string): string {
    const slug = normalizeProductSlug(explicitSlug ?? name);
    if (!isValidProductSlug(slug)) {
      throw new BadRequestException({
        code: PRODUCT_ERROR_CODES.invalidSlug,
        message:
          "Product name or slug must produce a valid lowercase URL-friendly slug",
      });
    }
    return slug;
  }

  private normalizeImages(
    images: readonly ProductImageInputDto[] | undefined,
  ): ProductImageCreateData[] | undefined {
    if (images === undefined) {
      return undefined;
    }

    if (images.length > PRODUCT_IMAGE_MAX_COUNT) {
      throw this.invalidImages(
        `A product can have at most ${PRODUCT_IMAGE_MAX_COUNT} images`,
      );
    }

    let primaryCount = 0;

    const normalized = images.map((image) => {
      const isPrimary = image.isPrimary ?? false;
      if (isPrimary) {
        primaryCount += 1;
      }

      return {
        url: image.url.trim(),
        altText: this.normalizeNullableText(image.altText),
        isPrimary,
        sortOrder: image.sortOrder ?? 0,
      };
    });

    if (primaryCount > 1) {
      throw this.invalidImages(
        "At most one product image can be marked as primary",
      );
    }

    return normalized;
  }

  private normalizeVariantCreate(dto: CreateProductVariantDto): {
    name: string;
    sku: string;
    unit: ProductVariantUnit;
    quantity: string;
    regularPrice: number;
    salePrice: number | null;
    isActive: boolean;
  } {
    const name = this.normalizeRequiredVariantName(dto.name);
    const sku = dto.sku.trim();
    const quantity = this.normalizeQuantityOrThrow(dto.quantity, dto.unit);
    const salePrice = dto.salePrice ?? null;

    if (!isValidPricePair(dto.regularPrice, salePrice)) {
      throw this.invalidPrice();
    }

    return {
      name,
      sku,
      unit: dto.unit,
      quantity,
      regularPrice: dto.regularPrice,
      salePrice,
      isActive: dto.isActive ?? true,
    };
  }

  private normalizeQuantityOrThrow(
    quantity: string,
    unit: ProductVariantUnit,
  ): string {
    const normalized = normalizeQuantity(quantity);

    if (!normalized || !isValidQuantityForUnit(normalized, unit)) {
      throw this.invalidQuantity();
    }

    return normalized;
  }

  private assertCategoryAssignable(
    state: CategoryWithParentState | null,
  ): asserts state is CategoryWithParentState {
    if (!state || state.deletedAt !== null) {
      throw new BadRequestException({
        code: PRODUCT_ERROR_CODES.invalidCategory,
        message: "Assigned category does not exist or has been deleted",
      });
    }
  }

  private assertCategoryPublishable(
    state: CategoryWithParentState | null,
  ): void {
    if (!state || state.deletedAt !== null || !state.isActive) {
      throw new BadRequestException({
        code: PRODUCT_ERROR_CODES.categoryUnavailable,
        message:
          "Products cannot be published under an inactive or deleted category",
      });
    }

    if (
      state.parentId !== null &&
      (state.parentIsActive !== true || state.parentDeletedAt !== null)
    ) {
      throw new BadRequestException({
        code: PRODUCT_ERROR_CODES.categoryUnavailable,
        message:
          "Products cannot be published under a category with an unavailable ancestor",
      });
    }
  }

  private hasProductUpdateFields(dto: UpdateProductDto): boolean {
    return (
      dto.categoryId !== undefined ||
      dto.name !== undefined ||
      dto.slug !== undefined ||
      dto.brand !== undefined ||
      dto.description !== undefined ||
      dto.status !== undefined ||
      dto.isFeatured !== undefined ||
      dto.images !== undefined
    );
  }

  private hasVariantUpdateFields(dto: UpdateProductVariantDto): boolean {
    return (
      dto.name !== undefined ||
      dto.sku !== undefined ||
      dto.unit !== undefined ||
      dto.quantity !== undefined ||
      dto.regularPrice !== undefined ||
      dto.salePrice !== undefined ||
      dto.isActive !== undefined
    );
  }

  private mapProductWriteError(error: unknown): unknown {
    if (isUniqueViolation(error, PRODUCT_SLUG_UNIQUE_CONSTRAINT)) {
      return this.slugConflict();
    }

    if (isUniqueViolation(error, PRODUCT_IMAGE_PRIMARY_UNIQUE_CONSTRAINT)) {
      return this.primaryImageConflict();
    }

    if (isCheckViolation(error)) {
      return new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Product data violates catalogue constraints",
      });
    }

    return error;
  }

  private mapVariantWriteError(error: unknown): unknown {
    if (isUniqueViolation(error, PRODUCT_VARIANT_SKU_UNIQUE_CONSTRAINT)) {
      return this.skuConflict();
    }

    if (isCheckViolation(error)) {
      return new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Variant data violates catalogue constraints",
      });
    }

    return error;
  }

  private productNotFound(): NotFoundException {
    return new NotFoundException({
      code: PRODUCT_ERROR_CODES.notFound,
      message: "Product not found",
    });
  }

  private variantNotFound(): NotFoundException {
    return new NotFoundException({
      code: PRODUCT_ERROR_CODES.variantNotFound,
      message: "Product variant not found",
    });
  }

  private updateEmpty(): BadRequestException {
    return new BadRequestException({
      code: PRODUCT_ERROR_CODES.updateEmpty,
      message: "At least one field must be provided to update a product",
    });
  }

  private variantUpdateEmpty(): BadRequestException {
    return new BadRequestException({
      code: PRODUCT_ERROR_CODES.variantUpdateEmpty,
      message: "At least one field must be provided to update a variant",
    });
  }

  private invalidPrice(): BadRequestException {
    return new BadRequestException({
      code: PRODUCT_ERROR_CODES.invalidPrice,
      message:
        "Sale price must be a positive minor-unit amount lower than the regular price",
    });
  }

  private invalidQuantity(): BadRequestException {
    return new BadRequestException({
      code: PRODUCT_ERROR_CODES.invalidQuantity,
      message:
        "Quantity must be a positive exact decimal; piece and pack units require whole integers",
    });
  }

  private invalidImages(message: string): BadRequestException {
    return new BadRequestException({
      code: PRODUCT_ERROR_CODES.invalidImages,
      message,
    });
  }

  private slugConflict(): ConflictException {
    return new ConflictException({
      code: PRODUCT_ERROR_CODES.slugConflict,
      message: "A product with this slug already exists",
    });
  }

  private skuConflict(): ConflictException {
    return new ConflictException({
      code: PRODUCT_ERROR_CODES.skuConflict,
      message: "A product variant with this SKU already exists",
    });
  }

  private primaryImageConflict(): ConflictException {
    return new ConflictException({
      code: PRODUCT_ERROR_CODES.primaryImageConflict,
      message: "Only one product image can be primary",
    });
  }

  private activeVariantRequired(message: string): ConflictException {
    return new ConflictException({
      code: PRODUCT_ERROR_CODES.activeVariantRequired,
      message,
    });
  }
}
