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
import { CategoriesService } from "./categories.service";
import { CategoryIdParamDto } from "./dto/category-id-param.dto";
import { CategoryResponseDto } from "./dto/category-response.dto";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { PaginatedCategoriesResponseDto } from "./dto/paginated-categories-response.dto";
import { QueryCategoryDto } from "./dto/query-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@ApiTags("admin")
@ApiCookieAuth(AUTH_COOKIE_AUTH_NAME)
@Roles("admin")
@Controller("admin/categories")
export class AdminCategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: "List all non-deleted categories (admin)",
    description:
      "Lists active and inactive categories, excluding soft-deleted rows.",
  })
  @ApiOkResponse({
    description: "Paginated category list",
    type: PaginatedCategoriesResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Invalid pagination, search, parent filter, or sorting parameters.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  listCategories(
    @Query() query: QueryCategoryDto,
  ): Promise<PaginatedCategoriesResponseDto> {
    return this.categoriesService.listAdmin(query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "Create a category (admin)" })
  @ApiCreatedResponse({
    description: "Category created",
    type: CategoryResponseDto,
  })
  @ApiBadRequestResponse({
    description: "Validation error or invalid parent/hierarchy relationship.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiConflictResponse({
    description: "A category with this slug already exists.",
  })
  createCategory(
    @Body() createCategoryDto: CreateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.create(createCategoryDto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update a category (admin)" })
  @ApiParam({
    name: "id",
    description: "Category UUID",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Category updated",
    type: CategoryResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Validation error, empty update, or invalid parent/hierarchy relationship.",
  })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Category was not found or has been soft-deleted.",
  })
  @ApiConflictResponse({
    description:
      "Duplicate slug or category has active subcategories and cannot be deactivated.",
  })
  updateCategory(
    @Param() params: CategoryIdParamDto,
    @Body() updateCategoryDto: UpdateCategoryDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.update(params.id, updateCategoryDto);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: "Soft-delete a category (admin)" })
  @ApiParam({
    name: "id",
    description: "Category UUID",
    format: "uuid",
  })
  @ApiNoContentResponse({ description: "Category soft-deleted" })
  @ApiBadRequestResponse({ description: "Invalid category UUID." })
  @ApiUnauthorizedResponse({ description: "Authentication is required." })
  @ApiForbiddenResponse({ description: "Administrator role is required." })
  @ApiNotFoundResponse({
    description: "Category was not found or has already been soft-deleted.",
  })
  @ApiConflictResponse({
    description:
      "Category has active subcategories and cannot be deleted until they are handled.",
  })
  async deleteCategory(@Param() params: CategoryIdParamDto): Promise<void> {
    await this.categoriesService.softDelete(params.id);
  }
}
