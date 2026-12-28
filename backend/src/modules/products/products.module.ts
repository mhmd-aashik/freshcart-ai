import { Module } from "@nestjs/common";

import { DatabaseModule } from "../../database/database.module";
import { CategoriesModule } from "../categories/categories.module";
import { AdminProductsController } from "./admin-products.controller";
import { ProductsController } from "./products.controller";
import { ProductsRepository } from "./products.repository";
import { ProductsService } from "./products.service";

@Module({
  imports: [DatabaseModule, CategoriesModule],
  controllers: [ProductsController, AdminProductsController],
  providers: [ProductsRepository, ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
