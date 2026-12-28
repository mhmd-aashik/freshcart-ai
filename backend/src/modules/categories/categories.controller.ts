import { Controller, Get, Param, Query } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";

import { Public } from "../auth/decorators/public.decorator";
import { CategoriesService } from "./categories.service";
import { CategoryIdParamDto } from "./dto/category-id-param.dto";
import { CategorySlugParamDto } from "./dto/category-slug-param.dto";
import { CategoryResponseDto } from "./dto/category-response.dto";
import { PaginatedCategoriesResponseDto } from "./dto/paginated-categories-response.dto";
import { QueryCategoryDto } from "./dto/query-category.dto";

@ApiTags("categories")
@Public()
@Controller("categories")
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: "List active public categories",
    description:
      "Returns active, non-deleted categories whose parent category is also active and non-deleted.",
  })
  @ApiOkResponse({
    description: "Paginated public category list",
    type: PaginatedCategoriesResponseDto,
  })
  @ApiBadRequestResponse({
    description:
      "Invalid pagination, search, parent filter, or sorting parameters.",
  })
  listCategories(
    @Query() query: QueryCategoryDto,
  ): Promise<PaginatedCategoriesResponseDto> {
    return this.categoriesService.listPublic(query);
  }

  @Get("slug/:slug")
  @ApiOperation({ summary: "Get a public category by slug" })
  @ApiParam({
    name: "slug",
    description: "Category slug",
    example: "vegetables",
  })
  @ApiOkResponse({
    description: "Public category details",
    type: CategoryResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid category slug." })
  @ApiNotFoundResponse({
    description: "Category was not found or is not publicly visible.",
  })
  getCategoryBySlug(
    @Param() params: CategorySlugParamDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.getPublicBySlug(params.slug);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get a public category by ID" })
  @ApiParam({
    name: "id",
    description: "Category UUID",
    format: "uuid",
  })
  @ApiOkResponse({
    description: "Public category details",
    type: CategoryResponseDto,
  })
  @ApiBadRequestResponse({ description: "Invalid category UUID." })
  @ApiNotFoundResponse({
    description: "Category was not found or is not publicly visible.",
  })
  getCategoryById(
    @Param() params: CategoryIdParamDto,
  ): Promise<CategoryResponseDto> {
    return this.categoriesService.getPublicById(params.id);
  }
}
