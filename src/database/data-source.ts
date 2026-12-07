
import 'dotenv/config';

import { DataSource } from 'typeorm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { User } from '../users/entities/user.entity.js';
import { Business } from '../businesses/entities/business.entity.js';
import { Category } from '../catalog/categories/entities/category.entity.js';
import { Product } from '../catalog/products/entities/product.entity.js';
import { ProductImage } from '../catalog/products/entities/product-image.entity.js';
import { CustomRequest } from '../manufacturing/requests/entities/custom-request.entity.js';
import { RequestAttachment } from '../manufacturing/requests/entities/request-attachment.entity.js';
import { RequestMeasurement } from '../manufacturing/requests/entities/request-measurement.entity.js';
import { RequestStatusHistory } from '../manufacturing/requests/entities/request-status-history.entity.js';
import { Quotation } from '../manufacturing/quotations/entities/quotation.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { OrderItem } from '../orders/entities/order-item.entity.js';
import { Payment } from '../payments/entities/payment.entity.js';
import { PaymentTransaction } from '../payments/entities/payment-transaction.entity.js';
import { SubscriptionPlan } from '../subscriptions/entities/subscription-plan.entity.js';
import { Subscription } from '../subscriptions/entities/subscription.entity.js';
import { Notification } from '../notifications/entities/notification.entity.js';
const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = dirname(currentFile);

export default new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT ?? 3306),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_DATABASE,

 entities: [
  User,
  Business,
  Category,
  Product,
  ProductImage,
  CustomRequest,
  RequestAttachment,
  RequestMeasurement,
  RequestStatusHistory,
  Quotation,
  Order,
  OrderItem,
  Payment,
  PaymentTransaction,
  SubscriptionPlan,
  Subscription,
  Notification
],

  migrations: [
    join(currentDirectory, 'migrations', '*.js'),
  ],

  synchronize: false,
  charset: 'utf8mb4',
  logging: true,

  migrationsTableName: 'migrations',
});
