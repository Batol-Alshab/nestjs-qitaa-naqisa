
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import configuration from './config/configuration.js';
import { validate } from './config/validation.schema.js';

import { DatabaseModule } from './database/database.module.js';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BusinessesModule } from './businesses/businesses.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { ManufacturingModule } from './manufacturing/manufacturing.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { SubscriptionsModule } from './subscriptions/subscriptions.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [configuration],
      validate,
    }),

    DatabaseModule,
    UsersModule,
    AuthModule,
    BusinessesModule,
    CatalogModule,
    ManufacturingModule,
    OrdersModule,
    PaymentsModule,
    SubscriptionsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
