import { Inject, Injectable } from "@nestjs/common";
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";

import { DATABASE } from "../../database/database.constants";
import type { Database } from "../../database/database.types";
import {
  categories,
  type Category,
  type NewCategory,
} from "../../database/schema/categories";
import type {
  CategorySortDirection,
  CategorySortField,
} from "./categories.constants";
import { DEFAULT_CATEGORY_SORT_FIELD } from "./categories.constants";

const parentCategories = alias(categories, "parent");
const categoryColumns = getTableColumns(categories);

export interface CategoryListParams {
  page: number;
  limit: number;
  search?: string;
  parentId?: string;
  sortBy: CategorySortField;
  sortDirection: CategorySortDirection;
}

export interface CategoryListResult {
  items: Category[];
  total: number;
}

export interface CategoryWithParentState {
  id: string;
  parentId: string | null;
  isActive: boolean;
  deletedAt: Date | null;
  parentIsActive: boolean | null;
  parentDeletedAt: Date | null;
}

export interface CategoryCreateData {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface CategoryUpdateChanges {
  name?: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (character) => `\\${character}`);
}

function getOrderBy(
  sortBy: CategorySortField,
  sortDirection: CategorySortDirection,
) {
  const sortColumns: Record<CategorySortField, AnyPgColumn> = {
    sortOrder: categories.sortOrder,
    name: categories.name,
    createdAt: categories.createdAt,
  };
  const column =
    sortColumns[sortBy] ?? sortColumns[DEFAULT_CATEGORY_SORT_FIELD];
  const direction = sortDirection === "desc" ? desc : asc;
  return [direction(column), asc(categories.id)];
}

function getPublicVisibilityCondition(): SQL {
  return (
    or(
      isNull(categories.parentId),
      and(
        isNotNull(parentCategories.id),
        isNull(parentCategories.deletedAt),
        eq(parentCategories.isActive, true),
      ),
    ) ?? sql`false`
  );
}

@Injectable()
export class CategoriesRepository {
  constructor(@Inject(DATABASE) private readonly db: Database) {}

  async withTransaction<T>(
    work: (repository: CategoriesRepository) => Promise<T>,
  ): Promise<T> {
    return this.db.transaction(async (transaction) => {
      // The transaction client exposes the same Drizzle query builders; cast
      // to the shared Database type so the scoped repository stays injectable.
      const scoped = new CategoriesRepository(transaction);
      return work(scoped);
    });
  }

  async create(data: CategoryCreateData): Promise<Category> {
    const rows = await this.db.insert(categories).values(data).returning();
    const created = rows[0];
    if (!created) {
      throw new Error("Category insert returned no row");
    }
    return created;
  }

  async findById(id: string): Promise<Category | null> {
    const rows = await this.db
      .select()
      .from(categories)
      .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
      .limit(1);
    return rows[0] ?? null;
  }

  async findByIdForUpdate(id: string): Promise<Category | null> {
    const rows = await this.db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1)
      .for("update");
    return rows[0] ?? null;
  }

  async findWithParentState(
    id: string,
  ): Promise<CategoryWithParentState | null> {
    const rows = await this.db
      .select({
        id: categories.id,
        parentId: categories.parentId,
        isActive: categories.isActive,
        deletedAt: categories.deletedAt,
        parentIsActive: parentCategories.isActive,
        parentDeletedAt: parentCategories.deletedAt,
      })
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(eq(categories.id, id))
      .limit(1);
    return rows[0] ?? null;
  }

  async findSubtreeIds(categoryId: string): Promise<string[]> {
    const condition =
      or(eq(categories.id, categoryId), eq(categories.parentId, categoryId)) ??
      sql`false`;
    const rows = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(condition);
    return rows.map((row) => row.id);
  }

  async findPubliclyVisibleIds(): Promise<string[]> {
    const rows = await this.db
      .select({ id: categories.id })
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(
        and(
          isNull(categories.deletedAt),
          eq(categories.isActive, true),
          getPublicVisibilityCondition(),
        ),
      );
    return rows.map((row) => row.id);
  }

  async lockByIds(ids: readonly string[]): Promise<Category[]> {
    const uniqueIds = [...new Set(ids)].sort();
    if (uniqueIds.length === 0) {
      return [];
    }
    return this.db
      .select()
      .from(categories)
      .where(inArray(categories.id, uniqueIds))
      .orderBy(asc(categories.id))
      .for("update");
  }

  /**
   * Finds any row with the slug, including soft-deleted rows, because the
   * unique constraint applies across all rows.
   */
  async findBySlug(slug: string): Promise<Category | null> {
    const rows = await this.db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  }

  async findPublicById(id: string): Promise<Category | null> {
    const rows = await this.db
      .select(categoryColumns)
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(
        and(
          eq(categories.id, id),
          isNull(categories.deletedAt),
          eq(categories.isActive, true),
          getPublicVisibilityCondition(),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async findPublicBySlug(slug: string): Promise<Category | null> {
    const rows = await this.db
      .select(categoryColumns)
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(
        and(
          eq(categories.slug, slug),
          isNull(categories.deletedAt),
          eq(categories.isActive, true),
          getPublicVisibilityCondition(),
        ),
      )
      .limit(1);
    return rows[0] ?? null;
  }

  async list(
    params: CategoryListParams,
    options: { publicOnly: boolean },
  ): Promise<CategoryListResult> {
    const conditions = [isNull(categories.deletedAt)];

    if (options.publicOnly) {
      conditions.push(eq(categories.isActive, true));
      conditions.push(getPublicVisibilityCondition());
    }
    if (params.parentId) {
      conditions.push(eq(categories.parentId, params.parentId));
    }
    if (params.search) {
      conditions.push(
        ilike(categories.name, `%${escapeLikePattern(params.search)}%`),
      );
    }

    const whereClause = and(...conditions);
    const orderBy = getOrderBy(params.sortBy, params.sortDirection);
    const offset = (params.page - 1) * params.limit;

    const totalRows = await this.db
      .select({ total: count() })
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(whereClause);

    const rows = await this.db
      .select(categoryColumns)
      .from(categories)
      .leftJoin(parentCategories, eq(categories.parentId, parentCategories.id))
      .where(whereClause)
      .orderBy(...orderBy)
      .limit(params.limit)
      .offset(offset);

    return {
      items: rows,
      total: Number(totalRows[0]?.total ?? 0),
    };
  }

  async update(
    id: string,
    changes: CategoryUpdateChanges,
  ): Promise<Category | null> {
    const values: Partial<NewCategory> = {
      ...changes,
      updatedAt: new Date(),
    };
    const rows = await this.db
      .update(categories)
      .set(values)
      .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
      .returning();
    return rows[0] ?? null;
  }

  async softDelete(id: string): Promise<Category | null> {
    const now = new Date();
    const rows = await this.db
      .update(categories)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
      .returning();
    return rows[0] ?? null;
  }

  async hasActiveChildren(parentId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          eq(categories.parentId, parentId),
          isNull(categories.deletedAt),
          eq(categories.isActive, true),
        ),
      )
      .limit(1);
    return rows.length > 0;
  }

  async hasNonDeletedChildren(parentId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(eq(categories.parentId, parentId), isNull(categories.deletedAt)),
      )
      .limit(1);
    return rows.length > 0;
  }
}
