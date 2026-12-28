import "reflect-metadata";

import { and, eq, inArray, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { NodeEnvironment, validateEnv } from "../src/config/env.validation";
import * as schema from "../src/database/schema";
import {
  categories,
  type ProductStatus,
  type ProductVariantUnit,
} from "../src/database/schema";
import { productVariants, products } from "../src/database/schema/products";

interface SeedVariant {
  name: string;
  sku: string;
  unit: ProductVariantUnit;
  quantity: string;
  regularPrice: number;
  salePrice?: number | null;
  isActive?: boolean;
}

interface SeedProduct {
  categorySlug: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  variants: readonly SeedVariant[];
}

const REQUIRED_CATEGORY_SLUGS = [
  "vegetables",
  "fruits",
  "dairy-eggs",
  "bakery",
  "pantry",
  "beverages",
  "household",
] as const;

const PRODUCT_SEED: readonly SeedProduct[] = [
  {
    categorySlug: "vegetables",
    name: "Vine Tomatoes",
    slug: "vine-tomatoes",
    brand: "FreshFarm",
    description: "Juicy vine-ripened tomatoes picked for everyday cooking.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "500 g pack",
        sku: "VEG-TOMATO-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 750,
        salePrice: 650,
      },
      {
        name: "1 kg pack",
        sku: "VEG-TOMATO-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1300,
      },
    ],
  },
  {
    categorySlug: "vegetables",
    name: "Baby Spinach",
    slug: "baby-spinach",
    brand: "GreenLeaf",
    description: "Tender washed spinach leaves for salads and smoothies.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "250 g bag",
        sku: "VEG-SPINACH-250G",
        unit: "g",
        quantity: "250",
        regularPrice: 550,
      },
      {
        name: "500 g bag",
        sku: "VEG-SPINACH-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 999,
      },
    ],
  },
  {
    categorySlug: "vegetables",
    name: "Organic Carrots",
    slug: "organic-carrots",
    brand: "GreenLeaf",
    description: "Sweet organic carrots for roasting, soups, and snacking.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g pack",
        sku: "VEG-CARROT-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 450,
      },
      {
        name: "1 kg pack",
        sku: "VEG-CARROT-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 800,
      },
    ],
  },
  {
    categorySlug: "vegetables",
    name: "Cucumbers",
    slug: "cucumbers",
    brand: "FreshFarm",
    description: "Crisp greenhouse cucumbers for salads and sandwiches.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g pack",
        sku: "VEG-CUCUMBER-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 600,
      },
      {
        name: "Pack of 3",
        sku: "VEG-CUCUMBER-3PACK",
        unit: "pack",
        quantity: "3",
        regularPrice: 1150,
      },
    ],
  },
  {
    categorySlug: "vegetables",
    name: "Broccoli",
    slug: "broccoli",
    brand: "FreshFarm",
    description: "Fresh green broccoli heads for steaming and stir-fries.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Single head",
        sku: "VEG-BROCCOLI-1PC",
        unit: "piece",
        quantity: "1",
        regularPrice: 725,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Cavendish Bananas",
    slug: "cavendish-bananas",
    brand: "Tropical Harvest",
    description: "Naturally sweet bananas for breakfast and snacking.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "500 g pack",
        sku: "FRT-BANANA-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 350,
      },
      {
        name: "1 kg pack",
        sku: "FRT-BANANA-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 650,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Red Apples",
    slug: "red-apples",
    brand: "Orchard Select",
    description: "Crisp red apples with a balanced sweet-tart flavor.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g pack",
        sku: "FRT-APPLE-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 500,
      },
      {
        name: "1 kg pack",
        sku: "FRT-APPLE-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 950,
        salePrice: 850,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Strawberries",
    slug: "strawberries",
    brand: "Orchard Select",
    description: "Sweet ripe strawberries for desserts and breakfast bowls.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "250 g punnet",
        sku: "FRT-STRAWBERRY-250G",
        unit: "g",
        quantity: "250",
        regularPrice: 1250,
      },
      {
        name: "500 g punnet",
        sku: "FRT-STRAWBERRY-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 2300,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Oranges",
    slug: "oranges",
    brand: "Citrus Grove",
    description: "Juicy oranges for snacking and fresh juice.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "1 kg pack",
        sku: "FRT-ORANGE-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 780,
      },
      {
        name: "2 kg pack",
        sku: "FRT-ORANGE-2KG",
        unit: "kg",
        quantity: "2",
        regularPrice: 1490,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Mangoes",
    slug: "mangoes",
    brand: "Tropical Harvest",
    description: "Fragrant ripe mangoes selected for sweetness.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Single mango",
        sku: "FRT-MANGO-1PC",
        unit: "piece",
        quantity: "1",
        regularPrice: 750,
      },
      {
        name: "1 kg pack",
        sku: "FRT-MANGO-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1450,
      },
    ],
  },
  {
    categorySlug: "fruits",
    name: "Seasonal Fruit Box",
    slug: "seasonal-fruit-box",
    brand: "Orchard Select",
    description: "Upcoming curated fruit box awaiting publication.",
    status: "draft",
    isFeatured: false,
    variants: [
      {
        name: "Family box",
        sku: "FRT-FRUITBOX-FAMILY",
        unit: "piece",
        quantity: "1",
        regularPrice: 5500,
      },
    ],
  },
  {
    categorySlug: "dairy-eggs",
    name: "Full Fat Milk",
    slug: "full-fat-milk",
    brand: "Meadow Fresh",
    description: "Fresh pasteurized full-fat cow milk.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "500 ml bottle",
        sku: "DRY-MILK-500ML",
        unit: "ml",
        quantity: "500",
        regularPrice: 400,
      },
      {
        name: "1 litre bottle",
        sku: "DRY-MILK-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 750,
      },
    ],
  },
  {
    categorySlug: "dairy-eggs",
    name: "Greek Yogurt",
    slug: "greek-yogurt",
    brand: "Meadow Fresh",
    description: "Thick strained natural yogurt with no added sugar.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g tub",
        sku: "DRY-YOGURT-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 1150,
      },
      {
        name: "1 kg tub",
        sku: "DRY-YOGURT-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 2100,
      },
    ],
  },
  {
    categorySlug: "dairy-eggs",
    name: "Cheddar Cheese",
    slug: "cheddar-cheese",
    brand: "Meadow Fresh",
    description: "Mature cheddar cheese for sandwiches and cooking.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "250 g block",
        sku: "DRY-CHEDDAR-250G",
        unit: "g",
        quantity: "250",
        regularPrice: 1500,
      },
      {
        name: "500 g block",
        sku: "DRY-CHEDDAR-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 2800,
        salePrice: 2599,
      },
    ],
  },
  {
    categorySlug: "dairy-eggs",
    name: "Farm Eggs",
    slug: "farm-eggs",
    brand: "Sunrise Farm",
    description: "Grade A brown eggs from local farms.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Half dozen",
        sku: "DRY-EGGS-6PC",
        unit: "piece",
        quantity: "6",
        regularPrice: 650,
      },
      {
        name: "Dozen",
        sku: "DRY-EGGS-12PC",
        unit: "piece",
        quantity: "12",
        regularPrice: 1250,
      },
    ],
  },
  {
    categorySlug: "dairy-eggs",
    name: "Salted Butter",
    slug: "salted-butter",
    brand: "Meadow Fresh",
    description: "Creamy salted butter for cooking and baking.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "250 g block",
        sku: "DRY-BUTTER-250G",
        unit: "g",
        quantity: "250",
        regularPrice: 1350,
      },
      {
        name: "500 g block",
        sku: "DRY-BUTTER-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 2500,
      },
    ],
  },
  {
    categorySlug: "bakery",
    name: "Sourdough Loaf",
    slug: "sourdough-loaf",
    brand: "Daily Bake",
    description: "Slow-fermented sourdough loaf with a crisp crust.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "Whole loaf",
        sku: "BAK-SOURDOUGH-1PC",
        unit: "piece",
        quantity: "1",
        regularPrice: 1200,
      },
    ],
  },
  {
    categorySlug: "bakery",
    name: "Whole Wheat Bread",
    slug: "whole-wheat-bread",
    brand: "Daily Bake",
    description: "Soft whole wheat sandwich bread baked daily.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Loaf",
        sku: "BAK-WHEAT-1PC",
        unit: "piece",
        quantity: "1",
        regularPrice: 850,
      },
      {
        name: "Pack of 2",
        sku: "BAK-WHEAT-2PACK",
        unit: "pack",
        quantity: "2",
        regularPrice: 1600,
      },
    ],
  },
  {
    categorySlug: "bakery",
    name: "Croissants",
    slug: "croissants",
    brand: "Daily Bake",
    description: "Buttery all-butter croissants baked fresh.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Pack of 2",
        sku: "BAK-CROISSANT-2PACK",
        unit: "pack",
        quantity: "2",
        regularPrice: 750,
      },
      {
        name: "Pack of 4",
        sku: "BAK-CROISSANT-4PACK",
        unit: "pack",
        quantity: "4",
        regularPrice: 1400,
      },
    ],
  },
  {
    categorySlug: "bakery",
    name: "Chocolate Muffins",
    slug: "chocolate-muffins",
    brand: "Daily Bake",
    description: "Double chocolate muffins for a sweet treat.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "Pack of 4",
        sku: "BAK-MUFFIN-4PACK",
        unit: "pack",
        quantity: "4",
        regularPrice: 1600,
        salePrice: 1450,
      },
    ],
  },
  {
    categorySlug: "pantry",
    name: "Basmati Rice",
    slug: "basmati-rice",
    brand: "Golden Grain",
    description: "Long-grain aromatic basmati rice.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "1 kg bag",
        sku: "PAN-RICE-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1150,
      },
      {
        name: "5 kg bag",
        sku: "PAN-RICE-5KG",
        unit: "kg",
        quantity: "5",
        regularPrice: 5250,
        salePrice: 4999,
      },
    ],
  },
  {
    categorySlug: "pantry",
    name: "Penne Pasta",
    slug: "penne-pasta",
    brand: "Golden Grain",
    description: "Durum wheat penne for quick family meals.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g pack",
        sku: "PAN-PENNE-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 675,
      },
      {
        name: "1 kg pack",
        sku: "PAN-PENNE-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1200,
      },
    ],
  },
  {
    categorySlug: "pantry",
    name: "Extra Virgin Olive Oil",
    slug: "extra-virgin-olive-oil",
    brand: "Golden Grain",
    description:
      "Cold-pressed extra virgin olive oil for dressings and cooking.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 ml bottle",
        sku: "PAN-OLIVE-500ML",
        unit: "ml",
        quantity: "500",
        regularPrice: 3250,
        salePrice: 2950,
      },
      {
        name: "1 litre bottle",
        sku: "PAN-OLIVE-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 5900,
      },
    ],
  },
  {
    categorySlug: "pantry",
    name: "Rolled Oats",
    slug: "rolled-oats",
    brand: "Golden Grain",
    description: "Whole grain rolled oats for porridge and baking.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g bag",
        sku: "PAN-OATS-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 950,
      },
      {
        name: "1 kg bag",
        sku: "PAN-OATS-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1700,
      },
    ],
  },
  {
    categorySlug: "pantry",
    name: "Tomato Passata",
    slug: "tomato-passata",
    brand: "Golden Grain",
    description: "Smooth strained tomatoes for sauces and stews.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 g carton",
        sku: "PAN-PASSATA-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 550,
      },
      {
        name: "1 kg carton",
        sku: "PAN-PASSATA-1KG",
        unit: "kg",
        quantity: "1",
        regularPrice: 1000,
      },
    ],
  },
  {
    categorySlug: "beverages",
    name: "Orange Juice",
    slug: "orange-juice",
    brand: "Citrus Grove",
    description: "Freshly squeezed orange juice with no added sugar.",
    status: "active",
    isFeatured: true,
    variants: [
      {
        name: "500 ml bottle",
        sku: "BEV-ORANGE-500ML",
        unit: "ml",
        quantity: "500",
        regularPrice: 700,
      },
      {
        name: "1 litre bottle",
        sku: "BEV-ORANGE-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 1250,
      },
    ],
  },
  {
    categorySlug: "beverages",
    name: "Still Water",
    slug: "still-water",
    brand: "PureSpring",
    description: "Natural still mineral water.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "1 litre bottle",
        sku: "BEV-WATER-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 250,
      },
      {
        name: "Pack of 6",
        sku: "BEV-WATER-6PACK",
        unit: "pack",
        quantity: "6",
        regularPrice: 1350,
      },
    ],
  },
  {
    categorySlug: "beverages",
    name: "Ground Coffee",
    slug: "ground-coffee",
    brand: "Roast House",
    description: "Medium-roast ground arabica coffee.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "250 g pack",
        sku: "BEV-COFFEE-250G",
        unit: "g",
        quantity: "250",
        regularPrice: 2250,
        salePrice: 1999,
      },
      {
        name: "500 g pack",
        sku: "BEV-COFFEE-500G",
        unit: "g",
        quantity: "500",
        regularPrice: 4200,
      },
    ],
  },
  {
    categorySlug: "beverages",
    name: "Green Tea Bags",
    slug: "green-tea-bags",
    brand: "Roast House",
    description: "Light and refreshing green tea bags.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "20 bags",
        sku: "BEV-GREENTEA-20PC",
        unit: "piece",
        quantity: "20",
        regularPrice: 1250,
      },
      {
        name: "40 bags",
        sku: "BEV-GREENTEA-40PC",
        unit: "piece",
        quantity: "40",
        regularPrice: 2300,
      },
    ],
  },
  {
    categorySlug: "beverages",
    name: "Sparkling Lemonade",
    slug: "sparkling-lemonade",
    brand: "Citrus Grove",
    description: "Discontinued sparkling lemonade.",
    status: "inactive",
    isFeatured: false,
    variants: [
      {
        name: "330 ml can",
        sku: "BEV-LEMONADE-330ML",
        unit: "ml",
        quantity: "330",
        regularPrice: 450,
        isActive: false,
      },
    ],
  },
  {
    categorySlug: "household",
    name: "Laundry Detergent",
    slug: "laundry-detergent",
    brand: "HomeCare",
    description: "Concentrated liquid laundry detergent.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "1 litre bottle",
        sku: "HOM-DETERGENT-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 1800,
      },
      {
        name: "2 litre bottle",
        sku: "HOM-DETERGENT-2L",
        unit: "litre",
        quantity: "2",
        regularPrice: 3300,
        salePrice: 2999,
      },
    ],
  },
  {
    categorySlug: "household",
    name: "Dishwashing Liquid",
    slug: "dishwashing-liquid",
    brand: "HomeCare",
    description: "Lemon-scented dishwashing liquid for everyday cleaning.",
    status: "active",
    isFeatured: false,
    variants: [
      {
        name: "500 ml bottle",
        sku: "HOM-DISH-500ML",
        unit: "ml",
        quantity: "500",
        regularPrice: 950,
      },
      {
        name: "1 litre bottle",
        sku: "HOM-DISH-1L",
        unit: "litre",
        quantity: "1",
        regularPrice: 1650,
      },
    ],
  },
  {
    categorySlug: "household",
    name: "Kitchen Paper Towels",
    slug: "kitchen-paper-towels",
    brand: "HomeCare",
    description: "Absorbent two-ply kitchen paper towels.",
    status: "inactive",
    isFeatured: false,
    variants: [
      {
        name: "Pack of 2",
        sku: "HOM-TOWELS-2PACK",
        unit: "pack",
        quantity: "2",
        regularPrice: 1150,
        isActive: false,
      },
    ],
  },
];

async function main(): Promise<void> {
  const nodeEnv = process.env["NODE_ENV"];
  if (
    nodeEnv !== NodeEnvironment.Development &&
    nodeEnv !== NodeEnvironment.Test
  ) {
    throw new Error(
      "Refusing to seed products: set NODE_ENV=development or NODE_ENV=test",
    );
  }

  const env = validateEnv({ ...process.env });
  const pool = new Pool({
    connectionString: env.DATABASE_URL,
    min: env.DATABASE_POOL_MIN,
    max: env.DATABASE_POOL_MAX,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });

  try {
    const db = drizzle(pool, { schema });

    const categoryRows = await db
      .select({
        id: categories.id,
        slug: categories.slug,
      })
      .from(categories)
      .where(
        and(
          inArray(categories.slug, [...REQUIRED_CATEGORY_SLUGS]),
          eq(categories.isActive, true),
          isNull(categories.deletedAt),
        ),
      );
    const categoryIdBySlug = new Map(
      categoryRows.map((category) => [category.slug, category.id] as const),
    );
    const missingCategories = REQUIRED_CATEGORY_SLUGS.filter(
      (slug) => !categoryIdBySlug.has(slug),
    );

    if (missingCategories.length > 0) {
      throw new Error(
        `Missing active categories: ${missingCategories.join(", ")}. Run "bun run db:seed:categories" first.`,
      );
    }

    const summary = await db.transaction(async (transaction) => {
      let createdProducts = 0;
      let createdVariants = 0;
      let skippedProducts = 0;
      let skippedVariants = 0;

      for (const seedProduct of PRODUCT_SEED) {
        const categoryId = categoryIdBySlug.get(seedProduct.categorySlug);

        if (!categoryId) {
          throw new Error(
            `Missing category for product seed: ${seedProduct.categorySlug}`,
          );
        }

        const insertedProducts = await transaction
          .insert(products)
          .values({
            categoryId,
            name: seedProduct.name,
            slug: seedProduct.slug,
            brand: seedProduct.brand,
            description: seedProduct.description,
            status: seedProduct.status,
            isFeatured: seedProduct.isFeatured,
            currency: "AED",
          })
          .onConflictDoNothing({ target: products.slug })
          .returning({ id: products.id });

        const productId = insertedProducts[0]?.id;

        if (!productId) {
          skippedProducts += 1;
          skippedVariants += seedProduct.variants.length;
          continue;
        }

        createdProducts += 1;

        for (const variant of seedProduct.variants) {
          const insertedVariants = await transaction
            .insert(productVariants)
            .values({
              productId,
              name: variant.name,
              sku: variant.sku,
              unit: variant.unit,
              quantity: variant.quantity,
              regularPrice: variant.regularPrice,
              salePrice: variant.salePrice ?? null,
              isActive: variant.isActive ?? true,
            })
            .onConflictDoNothing({ target: productVariants.sku })
            .returning({ id: productVariants.id });

          if (insertedVariants.length > 0) {
            createdVariants += 1;
          } else {
            skippedVariants += 1;
          }
        }
      }

      return {
        createdProducts,
        createdVariants,
        skippedProducts,
        skippedVariants,
      };
    });

    process.stdout.write(
      `Product seed complete: ${summary.createdProducts} products created, ${summary.createdVariants} variants created, ${summary.skippedProducts} existing products skipped, ${summary.skippedVariants} existing variants skipped.\n`,
    );
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Product seed failed"}\n`,
  );
  process.exit(1);
});
