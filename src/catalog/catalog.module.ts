
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Category } from './categories/entities/category.entity.js';
import { Product } from './products/entities/product.entity.js';
import { ProductImage } from './products/entities/product-image.entity.js';

import { CategoriesController } from './categories/categories.controller.js';
import { CategoriesService } from './categories/categories.service.js';
import { ProductsController } from './products/products.controller.js';
import { ProductsService } from './products/products.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Category,
      Product,
      ProductImage,
    ]),
  ],
  controllers: [
    CategoriesController,
    ProductsController
  ],
  providers: [
    CategoriesService,
    ProductsService
  ],
  exports: [TypeOrmModule],
})
export class CatalogModule {}
