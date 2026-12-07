
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';

import { Business } from '../businesses/entities/business.entity.js';
import { Subscription } from '../subscriptions/entities/subscription.entity.js';
import { Product } from '../catalog/products/entities/product.entity.js';
import { ProductImage } from '../catalog/products/entities/product-image.entity.js';
import { Category } from '../catalog/categories/entities/category.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Order,
      OrderItem,
      Product,
      ProductImage,
      Category,
      Business,
      Subscription,
    ]),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
