import { ApiProperty } from "@nestjs/swagger";

import type {
  Product,
  ProductImage,
  ProductVariant,
  ProductStatus,
  ProductVariantUnit,
} from "../../../database/schema/products";
import { resolveEffectivePrice } from "../product-pricing";

export class ProductImageResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty({ format: "uri" })
  readonly url: string;

  @ApiProperty({ type: String, nullable: true })
  readonly altText: string | null;

  @ApiProperty()
  readonly isPrimary: boolean;

  @ApiProperty()
  readonly sortOrder: number;

  constructor(image: ProductImage) {
    this.id = image.id;
    this.url = image.url;
    this.altText = image.altText;
    this.isPrimary = image.isPrimary;
    this.sortOrder = image.sortOrder;
  }
}

export class PublicProductVariantResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty()
  readonly sku: string;

  @ApiProperty({ enum: ["kg", "g", "litre", "ml", "piece", "pack"] })
  readonly unit: ProductVariantUnit;

  @ApiProperty({
    description: "Exact decimal quantity string with 3 decimal places",
    example: "500.000",
  })
  readonly quantity: string;

  @ApiProperty({
    description: "Regular price in AED minor units (fils)",
    example: 1250,
  })
  readonly regularPrice: number;

  @ApiProperty({
    description: "Optional sale price in AED minor units (fils)",
    nullable: true,
    example: 1050,
  })
  readonly salePrice: number | null;

  @ApiProperty({
    description:
      "Effective selling price in AED minor units (fils), calculated by the backend",
    example: 1050,
  })
  readonly effectivePrice: number;

  constructor(variant: ProductVariant) {
    this.id = variant.id;
    this.name = variant.name;
    this.sku = variant.sku;
    this.unit = variant.unit;
    this.quantity = variant.quantity;
    this.regularPrice = variant.regularPrice;
    this.salePrice = variant.salePrice;
    this.effectivePrice = resolveEffectivePrice(
      variant.regularPrice,
      variant.salePrice,
    );
  }
}

export class AdminProductVariantResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty({ format: "uuid" })
  readonly productId: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty()
  readonly sku: string;

  @ApiProperty({ enum: ["kg", "g", "litre", "ml", "piece", "pack"] })
  readonly unit: ProductVariantUnit;

  @ApiProperty({
    description: "Exact decimal quantity string with 3 decimal places",
    example: "500.000",
  })
  readonly quantity: string;

  @ApiProperty({
    description: "Regular price in AED minor units (fils)",
    example: 1250,
  })
  readonly regularPrice: number;

  @ApiProperty({
    description: "Optional sale price in AED minor units (fils)",
    nullable: true,
    example: 1050,
  })
  readonly salePrice: number | null;

  @ApiProperty({
    description:
      "Effective selling price in AED minor units (fils), calculated by the backend",
    example: 1050,
  })
  readonly effectivePrice: number;

  @ApiProperty()
  readonly isActive: boolean;

  @ApiProperty({ type: String, format: "date-time" })
  readonly createdAt: Date;

  @ApiProperty({ type: String, format: "date-time" })
  readonly updatedAt: Date;

  constructor(variant: ProductVariant) {
    this.id = variant.id;
    this.productId = variant.productId;
    this.name = variant.name;
    this.sku = variant.sku;
    this.unit = variant.unit;
    this.quantity = variant.quantity;
    this.regularPrice = variant.regularPrice;
    this.salePrice = variant.salePrice;
    this.effectivePrice = resolveEffectivePrice(
      variant.regularPrice,
      variant.salePrice,
    );
    this.isActive = variant.isActive;
    this.createdAt = variant.createdAt;
    this.updatedAt = variant.updatedAt;
  }
}

export class PublicProductResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty({ format: "uuid" })
  readonly categoryId: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty()
  readonly slug: string;

  @ApiProperty({ type: String, nullable: true })
  readonly brand: string | null;

  @ApiProperty({ type: String, nullable: true })
  readonly description: string | null;

  @ApiProperty()
  readonly isFeatured: boolean;

  @ApiProperty({ example: "AED" })
  readonly currency: string;

  @ApiProperty({ type: [ProductImageResponseDto] })
  readonly images: ProductImageResponseDto[];

  @ApiProperty({ type: [PublicProductVariantResponseDto] })
  readonly variants: PublicProductVariantResponseDto[];

  @ApiProperty({ type: String, format: "date-time" })
  readonly createdAt: Date;

  @ApiProperty({ type: String, format: "date-time" })
  readonly updatedAt: Date;

  constructor(
    product: Product,
    variants: readonly ProductVariant[],
    images: readonly ProductImage[],
  ) {
    this.id = product.id;
    this.categoryId = product.categoryId;
    this.name = product.name;
    this.slug = product.slug;
    this.brand = product.brand;
    this.description = product.description;
    this.isFeatured = product.isFeatured;
    this.currency = product.currency;
    this.images = images.map((image) => new ProductImageResponseDto(image));
    this.variants = variants.map(
      (variant) => new PublicProductVariantResponseDto(variant),
    );
    this.createdAt = product.createdAt;
    this.updatedAt = product.updatedAt;
  }
}

export class AdminProductResponseDto {
  @ApiProperty({ format: "uuid" })
  readonly id: string;

  @ApiProperty({ format: "uuid" })
  readonly categoryId: string;

  @ApiProperty()
  readonly name: string;

  @ApiProperty()
  readonly slug: string;

  @ApiProperty({ type: String, nullable: true })
  readonly brand: string | null;

  @ApiProperty({ type: String, nullable: true })
  readonly description: string | null;

  @ApiProperty({ enum: ["draft", "active", "inactive"] })
  readonly status: ProductStatus;

  @ApiProperty()
  readonly isFeatured: boolean;

  @ApiProperty({ example: "AED" })
  readonly currency: string;

  @ApiProperty({ type: [ProductImageResponseDto] })
  readonly images: ProductImageResponseDto[];

  @ApiProperty({ type: [AdminProductVariantResponseDto] })
  readonly variants: AdminProductVariantResponseDto[];

  @ApiProperty({ type: String, format: "date-time" })
  readonly createdAt: Date;

  @ApiProperty({ type: String, format: "date-time" })
  readonly updatedAt: Date;

  constructor(
    product: Product,
    variants: readonly ProductVariant[],
    images: readonly ProductImage[],
  ) {
    this.id = product.id;
    this.categoryId = product.categoryId;
    this.name = product.name;
    this.slug = product.slug;
    this.brand = product.brand;
    this.description = product.description;
    this.status = product.status;
    this.isFeatured = product.isFeatured;
    this.currency = product.currency;
    this.images = images.map((image) => new ProductImageResponseDto(image));
    this.variants = variants.map(
      (variant) => new AdminProductVariantResponseDto(variant),
    );
    this.createdAt = product.createdAt;
    this.updatedAt = product.updatedAt;
  }
}
