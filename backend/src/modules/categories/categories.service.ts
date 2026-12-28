import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import type { Category } from "../../database/schema/categories";
import {
  CategoriesRepository,
  type CategoryUpdateChanges,
  type CategoryWithParentState,
} from "./categories.repository";
import {
  CATEGORY_DEFAULT_LIMIT,
  CATEGORY_DEFAULT_PAGE,
  CATEGORY_ERROR_CODES,
  DEFAULT_CATEGORY_SORT_DIRECTION,
  DEFAULT_CATEGORY_SORT_FIELD,
  type CategorySortDirection,
  type CategorySortField,
} from "./categories.constants";
import {
  CATEGORY_SLUG_UNIQUE_CONSTRAINT,
  isUniqueViolation,
} from "./categories.errors";
import { isValidCategorySlug, normalizeCategorySlug } from "./category-slug";
import type { CreateCategoryDto } from "./dto/create-category.dto";
import { CategoryResponseDto } from "./dto/category-response.dto";
import { PaginatedCategoriesResponseDto } from "./dto/paginated-categories-response.dto";
import type { QueryCategoryDto } from "./dto/query-category.dto";
import type { UpdateCategoryDto } from "./dto/update-category.dto";

export type { CategoryWithParentState } from "./categories.repository";

@Injectable()
export class CategoriesService {
  constructor(private readonly categoriesRepository: CategoriesRepository) {}

  async getProductCategoryState(
    categoryId: string,
  ): Promise<CategoryWithParentState | null> {
    return this.categoriesRepository.findWithParentState(categoryId);
  }

  async getCategorySubtreeIds(categoryId: string): Promise<string[]> {
    return this.categoriesRepository.findSubtreeIds(categoryId);
  }

  async getPubliclyVisibleCategoryIds(): Promise<string[]> {
    return this.categoriesRepository.findPubliclyVisibleIds();
  }

  listPublic(query: QueryCategoryDto): Promise<PaginatedCategoriesResponseDto> {
    return this.list(query, { publicOnly: true });
  }

  listAdmin(query: QueryCategoryDto): Promise<PaginatedCategoriesResponseDto> {
    return this.list(query, { publicOnly: false });
  }

  async getPublicById(id: string): Promise<CategoryResponseDto> {
    const category = await this.categoriesRepository.findPublicById(id);
    if (!category) {
      throw this.categoryNotFound();
    }
    return new CategoryResponseDto(category);
  }

  async getPublicBySlug(slug: string): Promise<CategoryResponseDto> {
    const category = await this.categoriesRepository.findPublicBySlug(slug);
    if (!category) {
      throw this.categoryNotFound();
    }
    return new CategoryResponseDto(category);
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponseDto> {
    const name = this.normalizeRequiredName(dto.name);
    const slug = this.resolveSlug(dto.slug, name);
    const description = this.normalizeNullableText(dto.description);
    const imageUrl = this.normalizeNullableText(dto.imageUrl);
    const parentId = dto.parentId ?? null;

    try {
      return await this.categoriesRepository.withTransaction(async (tx) => {
        if (parentId !== null) {
          const parent = await tx.findByIdForUpdate(parentId);
          this.assertValidParent(parent, null);
        }

        const existingSlug = await tx.findBySlug(slug);
        if (existingSlug) {
          throw this.slugConflict();
        }

        const created = await tx.create({
          name,
          slug,
          description,
          imageUrl,
          parentId,
          isActive: dto.isActive ?? true,
          sortOrder: dto.sortOrder ?? 0,
        });
        return new CategoryResponseDto(created);
      });
    } catch (error: unknown) {
      if (isUniqueViolation(error, CATEGORY_SLUG_UNIQUE_CONSTRAINT)) {
        throw this.slugConflict();
      }
      throw error;
    }
  }

  async update(
    id: string,
    dto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    if (!this.hasUpdateFields(dto)) {
      throw new BadRequestException({
        code: CATEGORY_ERROR_CODES.updateEmpty,
        message: "At least one field must be provided to update a category",
      });
    }

    try {
      return await this.categoriesRepository.withTransaction(async (tx) => {
        // Read a snapshot only to discover the old parent for deterministic
        // locking; the authoritative row is re-read after locks are acquired.
        const snapshot = await tx.findById(id);
        if (!snapshot) {
          throw this.categoryNotFound();
        }

        const lockIds = [id, snapshot.parentId, dto.parentId].filter(
          (value): value is string => typeof value === "string",
        );
        const lockedRows = await tx.lockByIds(lockIds);
        const lockedById = new Map(lockedRows.map((row) => [row.id, row]));
        const target = lockedById.get(id);
        if (!target || target.deletedAt !== null) {
          throw this.categoryNotFound();
        }

        const effectiveParentId =
          dto.parentId === undefined ? target.parentId : dto.parentId;
        const shouldValidateParent =
          dto.parentId !== undefined || dto.isActive === true;

        if (shouldValidateParent && effectiveParentId !== null) {
          if (effectiveParentId === id) {
            throw this.invalidHierarchy("A category cannot be its own parent");
          }
          let parent = lockedById.get(effectiveParentId);
          if (!parent) {
            // The target's existing parent may have changed after the snapshot.
            const lockedParents = await tx.lockByIds([effectiveParentId]);
            parent = lockedParents.find((row) => row.id === effectiveParentId);
            if (parent) {
              lockedById.set(parent.id, parent);
            }
          }
          this.assertValidParent(parent ?? null, id);
        }

        if (
          effectiveParentId !== null &&
          (await tx.hasNonDeletedChildren(id))
        ) {
          throw this.invalidHierarchy(
            "Categories with subcategories cannot be moved under another category",
          );
        }

        if (dto.isActive === false && (await tx.hasActiveChildren(id))) {
          throw this.hasActiveChildrenConflict();
        }

        const changes: CategoryUpdateChanges = {};
        if (dto.name !== undefined) {
          changes.name = this.normalizeRequiredName(dto.name);
        }
        if (dto.slug !== undefined) {
          const slug = this.resolveSlug(dto.slug, target.name);
          if (slug !== target.slug) {
            const existingSlug = await tx.findBySlug(slug);
            if (existingSlug && existingSlug.id !== id) {
              throw this.slugConflict();
            }
          }
          changes.slug = slug;
        }
        if (dto.description !== undefined) {
          changes.description = this.normalizeNullableText(dto.description);
        }
        if (dto.imageUrl !== undefined) {
          changes.imageUrl = this.normalizeNullableText(dto.imageUrl);
        }
        if (dto.parentId !== undefined) {
          changes.parentId = dto.parentId;
        }
        if (dto.isActive !== undefined) {
          changes.isActive = dto.isActive;
        }
        if (dto.sortOrder !== undefined) {
          changes.sortOrder = dto.sortOrder;
        }

        const updated = await tx.update(id, changes);
        if (!updated) {
          throw this.categoryNotFound();
        }
        return new CategoryResponseDto(updated);
      });
    } catch (error: unknown) {
      if (isUniqueViolation(error, CATEGORY_SLUG_UNIQUE_CONSTRAINT)) {
        throw this.slugConflict();
      }
      throw error;
    }
  }

  async softDelete(id: string): Promise<void> {
    await this.categoriesRepository.withTransaction(async (tx) => {
      const target = await tx.findByIdForUpdate(id);
      if (!target || target.deletedAt !== null) {
        throw this.categoryNotFound();
      }
      if (await tx.hasActiveChildren(id)) {
        throw this.hasActiveChildrenConflict();
      }
      const deleted = await tx.softDelete(id);
      if (!deleted) {
        throw this.categoryNotFound();
      }
    });
  }

  private async list(
    query: QueryCategoryDto,
    options: { publicOnly: boolean },
  ): Promise<PaginatedCategoriesResponseDto> {
    const page = query.page ?? CATEGORY_DEFAULT_PAGE;
    const limit = query.limit ?? CATEGORY_DEFAULT_LIMIT;
    const sortBy: CategorySortField =
      query.sortBy ?? DEFAULT_CATEGORY_SORT_FIELD;
    const sortDirection: CategorySortDirection =
      query.sortDirection ?? DEFAULT_CATEGORY_SORT_DIRECTION;
    const search = query.search?.trim();

    const result = await this.categoriesRepository.list(
      {
        page,
        limit,
        sortBy,
        sortDirection,
        ...(search ? { search } : {}),
        ...(query.parentId ? { parentId: query.parentId } : {}),
      },
      options,
    );

    return new PaginatedCategoriesResponseDto(
      result.items.map((item) => new CategoryResponseDto(item)),
      page,
      limit,
      result.total,
    );
  }

  private normalizeRequiredName(name: string): string {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      throw new BadRequestException({
        code: "VALIDATION_ERROR",
        message: "Category name cannot be empty",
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
    const slug = normalizeCategorySlug(explicitSlug ?? name);
    if (!isValidCategorySlug(slug)) {
      throw new BadRequestException({
        code: CATEGORY_ERROR_CODES.invalidSlug,
        message:
          "Category name or slug must produce a valid lowercase URL-friendly slug",
      });
    }
    return slug;
  }

  private assertValidParent(
    parent: Category | null,
    targetId: string | null,
  ): void {
    if (!parent || parent.deletedAt !== null) {
      throw new BadRequestException({
        code: CATEGORY_ERROR_CODES.invalidParent,
        message: "Parent category does not exist or has been deleted",
      });
    }
    if (!parent.isActive) {
      throw new BadRequestException({
        code: CATEGORY_ERROR_CODES.invalidParent,
        message: "Parent category must be active",
      });
    }
    if (targetId !== null && parent.id === targetId) {
      throw this.invalidHierarchy("A category cannot be its own parent");
    }
    if (targetId !== null && parent.parentId === targetId) {
      throw this.invalidHierarchy("Circular category hierarchy is not allowed");
    }
    if (parent.parentId !== null) {
      throw this.invalidHierarchy(
        "Categories support a maximum hierarchy depth of two levels",
      );
    }
  }

  private hasUpdateFields(dto: UpdateCategoryDto): boolean {
    return (
      dto.name !== undefined ||
      dto.slug !== undefined ||
      dto.description !== undefined ||
      dto.imageUrl !== undefined ||
      dto.parentId !== undefined ||
      dto.isActive !== undefined ||
      dto.sortOrder !== undefined
    );
  }

  private categoryNotFound(): NotFoundException {
    return new NotFoundException({
      code: CATEGORY_ERROR_CODES.notFound,
      message: "Category not found",
    });
  }

  private slugConflict(): ConflictException {
    return new ConflictException({
      code: CATEGORY_ERROR_CODES.slugConflict,
      message: "A category with this slug already exists",
    });
  }

  private hasActiveChildrenConflict(): ConflictException {
    return new ConflictException({
      code: CATEGORY_ERROR_CODES.hasActiveChildren,
      message:
        "Category has active subcategories; handle them before deleting or deactivating this category",
    });
  }

  private invalidHierarchy(message: string): BadRequestException {
    return new BadRequestException({
      code: CATEGORY_ERROR_CODES.invalidHierarchy,
      message,
    });
  }
}
