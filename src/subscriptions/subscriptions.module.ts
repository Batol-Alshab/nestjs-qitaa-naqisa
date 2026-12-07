
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { SubscriptionPlan } from './entities/subscription-plan.entity.js';
import { Subscription } from './entities/subscription.entity.js';
import { SubscriptionPlansService } from './subscription-plans.service.js';
import { SubscriptionPlansController } from './subscription-plans.controller.js';
import { SubscriptionsController } from './subscriptions.controller.js';
import { SubscriptionsService } from './subscriptions.service.js';
import { Business } from '../businesses/entities/business.entity.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SubscriptionPlan,
      Business,
      Subscription,
    ]),
    NotificationsModule,
  ],
  controllers: [
    SubscriptionsController,
    SubscriptionPlansController,
  ],
  providers: [
    SubscriptionsService,
    SubscriptionPlansService,
  ],
  exports: [TypeOrmModule, SubscriptionsService ,SubscriptionPlansService],
})
export class SubscriptionsModule {}
