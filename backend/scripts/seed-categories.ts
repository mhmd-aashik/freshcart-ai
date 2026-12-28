import "reflect-metadata";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { NodeEnvironment, validateEnv } from "../src/config/env.validation";
import * as schema from "../src/database/schema";
import { categories } from "../src/database/schema/categories";

interface SeedChildCategory {
  name: string;
  slug: string;
}

interface SeedRootCategory {
  name: string;
  slug: string;
  children: readonly SeedChildCategory[];
}

const CATEGORY_SEED: readonly SeedRootCategory[] = [
  {
    name: "Vegetables",
    slug: "vegetables",
    children: [
      { name: "Leafy Greens", slug: "leafy-greens" },
      { name: "Root Vegetables", slug: "root-vegetables" },
    ],
  },
  {
    name: "Fruits",
    slug: "fruits",
    children: [
      { name: "Berries", slug: "berries" },
      { name: "Citrus", slug: "citrus" },
    ],
  },
  {
    name: "Dairy & Eggs",
    slug: "dairy-eggs",
    children: [
      { name: "Milk", slug: "milk" },
      { name: "Cheese", slug: "cheese" },
    ],
  },
  {
    name: "Meat & Seafood",
    slug: "meat-seafood",
    children: [
      { name: "Poultry", slug: "poultry" },
      { name: "Seafood", slug: "seafood" },
    ],
  },
  {
    name: "Bakery",
    slug: "bakery",
    children: [
      { name: "Bread", slug: "bread" },
      { name: "Pastries", slug: "pastries" },
    ],
  },
  {
    name: "Pantry",
    slug: "pantry",
    children: [
      { name: "Grains & Pasta", slug: "grains-pasta" },
      { name: "Oils & Sauces", slug: "oils-sauces" },
    ],
  },
  {
    name: "Beverages",
    slug: "beverages",
    children: [
      { name: "Coffee & Tea", slug: "coffee-tea" },
      { name: "Juices", slug: "juices" },
    ],
  },
  {
    name: "Household",
    slug: "household",
    children: [
      { name: "Cleaning Supplies", slug: "cleaning-supplies" },
      { name: "Paper Goods", slug: "paper-goods" },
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
      "Refusing to seed categories: set NODE_ENV=development or NODE_ENV=test",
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
    const summary = await db.transaction(async (tx) => {
      let createdRoots = 0;
      let createdChildren = 0;
      let skipped = 0;

      for (const [rootIndex, root] of CATEGORY_SEED.entries()) {
        const insertedRoots = await tx
          .insert(categories)
          .values({
            name: root.name,
            slug: root.slug,
            isActive: true,
            sortOrder: rootIndex + 1,
          })
          .onConflictDoNothing({ target: categories.slug })
          .returning({ id: categories.id });

        let parentId = insertedRoots[0]?.id;
        if (parentId) {
          createdRoots += 1;
        } else {
          skipped += 1;
          const existingRows = await tx
            .select({
              id: categories.id,
              parentId: categories.parentId,
              isActive: categories.isActive,
              deletedAt: categories.deletedAt,
            })
            .from(categories)
            .where(eq(categories.slug, root.slug))
            .limit(1);
          const existing = existingRows[0];
          if (
            !existing ||
            existing.parentId !== null ||
            existing.deletedAt !== null ||
            !existing.isActive
          ) {
            skipped += root.children.length;
            continue;
          }
          parentId = existing.id;
        }

        for (const [childIndex, child] of root.children.entries()) {
          const insertedChildren = await tx
            .insert(categories)
            .values({
              name: child.name,
              slug: child.slug,
              parentId,
              isActive: true,
              sortOrder: childIndex + 1,
            })
            .onConflictDoNothing({ target: categories.slug })
            .returning({ id: categories.id });
          if (insertedChildren.length > 0) {
            createdChildren += 1;
          } else {
            skipped += 1;
          }
        }
      }

      return { createdRoots, createdChildren, skipped };
    });

    process.stdout.write(
      `Category seed complete: ${summary.createdRoots} root categories created, ${summary.createdChildren} subcategories created, ${summary.skipped} existing records skipped.\n`,
    );
  } finally {
    await pool.end();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : "Category seed failed"}\n`,
  );
  process.exit(1);
});
