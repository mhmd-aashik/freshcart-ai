CREATE TYPE "public"."product_status" AS ENUM('draft', 'active', 'inactive');--> statement-breakpoint
CREATE TYPE "public"."product_variant_unit" AS ENUM('kg', 'g', 'litre', 'ml', 'piece', 'pack');--> statement-breakpoint
CREATE TABLE "product_images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"url" varchar(2048) NOT NULL,
	"alt_text" varchar(255),
	"is_primary" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "product_images_url_not_blank" CHECK (btrim("product_images"."url") <> ''),
	CONSTRAINT "product_images_url_http" CHECK ("product_images"."url" ~* '^https?://'),
	CONSTRAINT "product_images_sort_order_non_negative" CHECK ("product_images"."sort_order" >= 0)
);
--> statement-breakpoint
CREATE TABLE "product_variants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"name" varchar(120) NOT NULL,
	"sku" varchar(64) NOT NULL,
	"unit" "product_variant_unit" NOT NULL,
	"quantity" numeric(12, 3) NOT NULL,
	"regular_price" integer NOT NULL,
	"sale_price" integer,
	"effective_price" integer GENERATED ALWAYS AS (coalesce(sale_price, regular_price)) STORED NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "product_variants_sku_unique" UNIQUE("sku"),
	CONSTRAINT "product_variants_name_not_blank" CHECK (btrim("product_variants"."name") <> ''),
	CONSTRAINT "product_variants_sku_format" CHECK ("product_variants"."sku" ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'),
	CONSTRAINT "product_variants_quantity_positive" CHECK ("product_variants"."quantity" > 0),
	CONSTRAINT "product_variants_integer_units" CHECK ("product_variants"."unit" not in ('piece', 'pack') or "product_variants"."quantity" = trunc("product_variants"."quantity")),
	CONSTRAINT "product_variants_regular_price_positive" CHECK ("product_variants"."regular_price" > 0),
	CONSTRAINT "product_variants_sale_price_valid" CHECK ("product_variants"."sale_price" is null or ("product_variants"."sale_price" > 0 and "product_variants"."sale_price" < "product_variants"."regular_price"))
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"name" varchar(200) NOT NULL,
	"slug" varchar(220) NOT NULL,
	"brand" varchar(120),
	"description" varchar(5000),
	"status" "product_status" DEFAULT 'draft' NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"currency" varchar(3) DEFAULT 'AED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "products_slug_unique" UNIQUE("slug"),
	CONSTRAINT "products_name_not_blank" CHECK (btrim("products"."name") <> ''),
	CONSTRAINT "products_brand_not_blank" CHECK ("products"."brand" is null or btrim("products"."brand") <> ''),
	CONSTRAINT "products_currency_format" CHECK ("products"."currency" ~ '^[A-Z]{3}$')
);
--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_images_product_id_sort_idx" ON "product_images" USING btree ("product_id","sort_order","id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_images_one_primary_idx" ON "product_images" USING btree ("product_id") WHERE "product_images"."is_primary" = true;--> statement-breakpoint
CREATE INDEX "product_variants_product_id_idx" ON "product_variants" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "product_variants_active_product_price_idx" ON "product_variants" USING btree ("product_id","effective_price") WHERE "product_variants"."deleted_at" is null and "product_variants"."is_active" = true;--> statement-breakpoint
CREATE INDEX "products_category_id_idx" ON "products" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "products_status_idx" ON "products" USING btree ("status");--> statement-breakpoint
CREATE INDEX "products_public_listing_idx" ON "products" USING btree ("created_at","id") WHERE "products"."deleted_at" is null and "products"."status" = 'active';--> statement-breakpoint
CREATE INDEX "products_featured_public_idx" ON "products" USING btree ("created_at","id") WHERE "products"."is_featured" = true and "products"."deleted_at" is null and "products"."status" = 'active';--> statement-breakpoint
CREATE INDEX "products_brand_lower_idx" ON "products" USING btree (lower("brand")) WHERE "products"."brand" is not null;