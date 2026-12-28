import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  getTableColumns,
  gte,
  ilike,
  inArray,
  isNull,
  lte,
  sql,
  type SQL,
  type SQLWrapper,
} from "drizzle-orm";

import { DATABASE } from "../../database/database.constants";
import type { Database } from "../../database/database.types";
import {
  productImages,
  products,
  productVariants,
  type Product,
  type ProductImage,
  type ProductStatus,
  type ProductVariant,
} from "../../database/schema/products";
import type {
  ProductSortDirection,
  ProductSortField,
} from "./products.constants";

export interface ProductListParams {
  page: number;
  limit: number;
  search?: string;
  brand?: string;
  categoryIds?: readonly string[];
  availableCategoryIds?: readonly string[];
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  status?: ProductStatus;
  sortBy: ProductSortField;
  sortDirection: ProductSortDirection;
}

export interface ProductListOptions {
  publicOnly: boolean;
}

export interface ProductListResult {
  items: Product[];
  total: number;
}

export interface ProductCreateData {
  categoryId: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  currency: string;
}

export interface ProductUpdateChanges {
  categoryId?: string;
  name?: string;
  slug?: string;
  brand?: string | null;
  description?: string | null;
  status?: ProductStatus;
  isFeatured?: boolean;
  updatedAt: Date;
}

export interface ProductVariantCreateData {
  productId: string;
  name: string;
  sku: string;
  unit: ProductVariant["unit"];
  quantity: string;
  regularPrice: number;
  salePrice: number | null;
  isActive: boolean;
}

export interface ProductVariantUpdateChanges {
  name?: string;
  sku?: string;
  unit?: ProductVariant["unit"];
  quantity?: string;
  regularPrice?: number;
  salePrice?: number | null;
  isActive?: boolean;
  updatedAt: Date;
}

export interface ProductImageCreateData {
  url: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function categoryIdsCondition(ids: readonly string[]): SQL {
  if (ids.length === 0) {
    return sql`false`;
  }

  return inArray(products.categoryId, [...ids]);
}

function minActivePriceExpression(): SQL<number | null> {
  return sql<number | null>`(
    select min(${productVariants.effectivePrice})
    from ${productVariants}
    where ${productVariants.productId} = ${products.id}
      and ${productVariants.deletedAt} is null
      and ${productVariants.isActive} = true
  )`;
}

function getOrderBy(
  sortBy: ProductSortField,
  sortDirection: ProductSortDirection,
): SQL[] {
  if (sortBy === "price") {
    const priceExpression = minActivePriceExpression();
    const priceOrder =
      sortDirection === "desc"
        ? sql`${priceExpression} desc nulls last`
        : sql`${priceExpression} asc nulls last`;
    return [priceOrder, asc(products.id)];
  }

  const column: SQLWrapper =
    sortBy === "name" ? products.name : products.createdAt;
  const primaryOrder = sortDirection === "desc" ? desc(column) : asc(column);
  return [primaryOrder, asc(products.id)];
}

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async withTransaction<T>(
    work: (repository: ProductsRepository) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (transaction) => {
      const scoped = new ProductsRepository(transaction);
      return work(scoped);
    });
  }

  async createProduct(data: ProductCreateData): Promise<Product> {
    const rows = await this.db.insert(products).values(data).returning();
    const created = rows[0];
    if (!created) {
      throw new Error("Product insert returned no row");
    }
    return created;
  }

  async updateProduct(
    id: string,
    changes: ProductUpdateChanges,
  ): Promise<Product | null> {
    const rows = await this.db
      .update(products)
      .set(changes)
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .returning();
    return rows[0] ?? null;
  }

  async softDeleteProduct(
    id: string,
    timestamp: Date,
  ): Promise<Product | null> {
    const rows = await this.db
      .update(products)
      .set({ deletedAt: timestamp, updatedAt: timestamp })
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .returning();
    return rows[0] ?? null;
  }

  async lockProductById(id: string): Promise<Product | null> {
    const rows = await this.db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1)
      .for("update");
    return rows[0] ?? null;
  }

  async findAdminProductById(id: string): Promise<Product | null> {
    const rows = await this.db
      .select()
      .from(products)
      .where(and(eq(products.id, id), isNull(products.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  private publicConditions(availableCategoryIds: readonly string[]): SQL[] {
    return [
      isNull(products.deletedAt),
      eq(products.status, "active"),
      categoryIdsCondition(availableCategoryIds),
      this.hasActiveVariantCondition(),
    ];
  }

  private hasActiveVariantCondition(): SQL {
    return exists(
      this.db
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.productId, products.id),
            isNull(productVariants.deletedAt),
            eq(productVariants.isActive, true),
          ),
        ),
    );
  }

  private hasActiveVariantInPriceRangeCondition(
    minPrice: number | undefined,
    maxPrice: number | undefined,
  ): SQL {
    const conditions: SQL[] = [
      eq(productVariants.productId, products.id),
      isNull(productVariants.deletedAt),
      eq(productVariants.isActive, true),
    ];

    if (minPrice !== undefined) {
      conditions.push(gte(productVariants.effectivePrice, minPrice));
    }

    if (maxPrice !== undefined) {
      conditions.push(lte(productVariants.effectivePrice, maxPrice));
    }

    return exists(
      this.db
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(and(...conditions)),
    );
  }

  async findPublicProductById(
    id: string,
    availableCategoryIds: readonly string[],
  ): Promise<Product | null> {
    if (availableCategoryIds.length === 0) {
      return null;
    }

    const rows = await this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.id, id),
          ...this.publicConditions(availableCategoryIds),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async findPublicProductBySlug(
    slug: string,
    availableCategoryIds: readonly string[],
  ): Promise<Product | null> {
    if (availableCategoryIds.length === 0) {
      return null;
    }

    const rows = await this.db
      .select()
      .from(products)
      .where(
        and(
          eq(products.slug, slug),
          ...this.publicConditions(availableCategoryIds),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async listProducts(
    params: ProductListParams,
    options: ProductListOptions,
  ): Promise<ProductListResult> {
    const conditions: SQL[] = [isNull(products.deletedAt)];

    if (options.publicOnly) {
      conditions.push(eq(products.status, "active"));
      conditions.push(categoryIdsCondition(params.availableCategoryIds ?? []));
      conditions.push(this.hasActiveVariantCondition());
    } else if (params.status) {
      conditions.push(eq(products.status, params.status));
    }

    if (params.search) {
      conditions.push(
        ilike(products.name, `%${escapeLikePattern(params.search)}%`),
      );
    }

    if (params.brand) {
      conditions.push(
        eq(sql`lower(${products.brand})`, params.brand.toLowerCase()),
      );
    }

    if (params.categoryIds !== undefined) {
      conditions.push(categoryIdsCondition(params.categoryIds));
    }

    if (params.featured !== undefined) {
      conditions.push(eq(products.isFeatured, params.featured));
    }

    if (params.minPrice !== undefined || params.maxPrice !== undefined) {
      conditions.push(
        this.hasActiveVariantInPriceRangeCondition(
          params.minPrice,
          params.maxPrice,
        ),
      );
    }

    const whereClause = and(...conditions) ?? sql`false`;
    const orderBy = getOrderBy(params.sortBy, params.sortDirection);

    const totalRows = await this.db
      .select({ total: count() })
      .from(products)
      .where(whereClause);

    const rows = await this.db
      .select(getTableColumns(products))
      .from(products)
      .where(whereClause)
      .orderBy(...orderBy)
      .limit(params.limit)
      .offset((params.page - 1) * params.limit);

    return {
      items: rows,
      total: Number(totalRows[0]?.total ?? 0),
    };
  }

  async findVariantsByProductIds(
    productIds: readonly string[],
    options: ProductListOptions,
  ): Promise<ProductVariant[]> {
    if (productIds.length === 0) {
      return [];
    }

    const conditions: SQL[] = [
      inArray(productVariants.productId, [...productIds]),
      isNull(productVariants.deletedAt),
    ];

    if (options.publicOnly) {
      conditions.push(eq(productVariants.isActive, true));
    }

    return this.db
      .select()
      .from(productVariants)
      .where(and(...conditions))
      .orderBy(
        asc(productVariants.productId),
        asc(productVariants.createdAt),
        asc(productVariants.id),
      );
  }

  async findVariantForUpdate(
    productId: string,
    variantId: string,
  ): Promise<ProductVariant | null> {
    const rows = await this.db
      .select()
      .from(productVariants)
      .where(
        and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, productId),
          isNull(productVariants.deletedAt),
        ),
      )
      .limit(1)
      .for("update");
    return rows[0] ?? null;
  }

  async createVariant(data: ProductVariantCreateData): Promise<ProductVariant> {
    const rows = await this.db.insert(productVariants).values(data).returning();
    const created = rows[0];
    if (!created) {
      throw new Error("Product variant insert returned no row");
    }
    return created;
  }

  async updateVariant(
    productId: string,
    variantId: string,
    changes: ProductVariantUpdateChanges,
  ): Promise<ProductVariant | null> {
    const rows = await this.db
      .update(productVariants)
      .set(changes)
      .where(
        and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, productId),
          isNull(productVariants.deletedAt),
        ),
      )
      .returning();
    return rows[0] ?? null;
  }

  async softDeleteVariant(
    productId: string,
    variantId: string,
    timestamp: Date,
  ): Promise<ProductVariant | null> {
    const rows = await this.db
      .update(productVariants)
      .set({ deletedAt: timestamp, updatedAt: timestamp })
      .where(
        and(
          eq(productVariants.id, variantId),
          eq(productVariants.productId, productId),
          isNull(productVariants.deletedAt),
        ),
      )
      .returning();
    return rows[0] ?? null;
  }

  async softDeleteVariantsByProductId(
    productId: string,
    timestamp: Date,
  ): Promise<void> {
    await this.db
      .update(productVariants)
      .set({ deletedAt: timestamp, updatedAt: timestamp })
      .where(
        and(
          eq(productVariants.productId, productId),
          isNull(productVariants.deletedAt),
        ),
      );
  }

  async countActiveVariants(productId: string): Promise<number> {
    const rows = await this.db
      .select({ total: count() })
      .from(productVariants)
      .where(
        and(
          eq(productVariants.productId, productId),
          isNull(productVariants.deletedAt),
          eq(productVariants.isActive, true),
        ),
      );
    return Number(rows[0]?.total ?? 0);
  }

  async insertImages(
    productId: string,
    images: readonly ProductImageCreateData[],
  ): Promise<ProductImage[]> {
    if (images.length === 0) {
      return [];
    }

    return this.db
      .insert(productImages)
      .values(
        images.map((image) => ({
          productId,
          url: image.url,
          altText: image.altText,
          isPrimary: image.isPrimary,
          sortOrder: image.sortOrder,
        })),
      )
      .returning();
  }

  async deleteImagesByProductId(productId: string): Promise<void> {
    await this.db
      .delete(productImages)
      .where(eq(productImages.productId, productId));
  }

  async findImagesByProductIds(
    productIds: readonly string[],
  ): Promise<ProductImage[]> {
    if (productIds.length === 0) {
      return [];
    }

    return this.db
      .select()
      .from(productImages)
      .where(inArray(productImages.productId, [...productIds]))
      .orderBy(
        asc(productImages.productId),
        asc(productImages.sortOrder),
        asc(productImages.id),
      );
  }
}
