import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { categories } from "./categories";

export const PRODUCT_STATUS_VALUES = ["draft", "active", "inactive"] as const;

export type ProductStatus = (typeof PRODUCT_STATUS_VALUES)[number];

export const productStatusEnum = pgEnum(
  "product_status",
  PRODUCT_STATUS_VALUES,
);

export const PRODUCT_VARIANT_UNIT_VALUES = [
  "kg",
  "g",
  "litre",
  "ml",
  "piece",
  "pack",
] as const;

export type ProductVariantUnit = (typeof PRODUCT_VARIANT_UNIT_VALUES)[number];

export const productVariantUnitEnum = pgEnum(
  "product_variant_unit",
  PRODUCT_VARIANT_UNIT_VALUES,
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 200 }).notNull(),
    slug: varchar("slug", { length: 220 }).notNull(),
    brand: varchar("brand", { length: 120 }),
    description: varchar("description", { length: 5000 }),
    status: productStatusEnum("status").notNull().default("draft"),
    isFeatured: boolean("is_featured").notNull().default(false),
    currency: varchar("currency", { length: 3 }).notNull().default("AED"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    unique("products_slug_unique").on(table.slug),
    index("products_category_id_idx").on(table.categoryId),
    index("products_status_idx").on(table.status),
    index("products_public_listing_idx")
      .on(table.createdAt, table.id)
      .where(sql`${table.deletedAt} is null and ${table.status} = 'active'`),
    index("products_featured_public_idx")
      .on(table.createdAt, table.id)
      .where(
        sql`${table.isFeatured} = true and ${table.deletedAt} is null and ${table.status} = 'active'`,
      ),
    index("products_brand_lower_idx")
      .on(sql`lower(${table.brand})`)
      .where(sql`${table.brand} is not null`),
    check("products_name_not_blank", sql`btrim(${table.name}) <> ''`),
    check(
      "products_brand_not_blank",
      sql`${table.brand} is null or btrim(${table.brand}) <> ''`,
    ),
    check("products_currency_format", sql`${table.currency} ~ '^[A-Z]{3}$'`),
  ],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    name: varchar("name", { length: 120 }).notNull(),
    sku: varchar("sku", { length: 64 }).notNull(),
    unit: productVariantUnitEnum("unit").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
    regularPrice: integer("regular_price").notNull(),
    salePrice: integer("sale_price"),
    effectivePrice: integer("effective_price")
      .generatedAlwaysAs(sql`coalesce(sale_price, regular_price)`)
      .notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [
    unique("product_variants_sku_unique").on(table.sku),
    index("product_variants_product_id_idx").on(table.productId),
    index("product_variants_active_product_price_idx")
      .on(table.productId, table.effectivePrice)
      .where(sql`${table.deletedAt} is null and ${table.isActive} = true`),
    check("product_variants_name_not_blank", sql`btrim(${table.name}) <> ''`),
    check(
      "product_variants_sku_format",
      sql`${table.sku} ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'`,
    ),
    check("product_variants_quantity_positive", sql`${table.quantity} > 0`),
    check(
      "product_variants_integer_units",
      sql`${table.unit} not in ('piece', 'pack') or ${table.quantity} = trunc(${table.quantity})`,
    ),
    check(
      "product_variants_regular_price_positive",
      sql`${table.regularPrice} > 0`,
    ),
    check(
      "product_variants_sale_price_valid",
      sql`${table.salePrice} is null or (${table.salePrice} > 0 and ${table.salePrice} < ${table.regularPrice})`,
    ),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    url: varchar("url", { length: 2048 }).notNull(),
    altText: varchar("alt_text", { length: 255 }),
    isPrimary: boolean("is_primary").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("product_images_product_id_sort_idx").on(
      table.productId,
      table.sortOrder,
      table.id,
    ),
    uniqueIndex("product_images_one_primary_idx")
      .on(table.productId)
      .where(sql`${table.isPrimary} = true`),
    check("product_images_url_not_blank", sql`btrim(${table.url}) <> ''`),
    check("product_images_url_http", sql`${table.url} ~* '^https?://'`),
    check(
      "product_images_sort_order_non_negative",
      sql`${table.sortOrder} >= 0`,
    ),
  ],
);

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductVariant = typeof productVariants.$inferSelect;
export type NewProductVariant = typeof productVariants.$inferInsert;
export type ProductImage = typeof productImages.$inferSelect;
export type NewProductImage = typeof productImages.$inferInsert;
