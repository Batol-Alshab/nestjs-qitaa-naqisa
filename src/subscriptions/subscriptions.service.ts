import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Subscription } from './entities/subscription.entity.js';
import { SubscriptionPlan } from './entities/subscription-plan.entity.js';
import { Business } from '../businesses/entities/business.entity.js';
import { User } from '../users/entities/user.entity.js';

import { SubscriptionStatus } from '../common/enums/subscription-status.enum.js';

import { CreateSubscriptionDto } from './dto/create-subscription.dto.js';
import { ReviewSubscriptionDto } from './dto/review-subscription.dto.js';
import { BusinessStatus } from '../common/enums/business-status.enum.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { NotificationType } from '../common/enums/notification-type.enum.js';

@Injectable()
export class SubscriptionsService {
  constructor(
    @InjectRepository(Subscription)
    private readonly subscriptionsRepository: Repository<Subscription>,

    @InjectRepository(SubscriptionPlan)
    private readonly plansRepository: Repository<SubscriptionPlan>,

    @InjectRepository(Business)
    private readonly businessesRepository: Repository<Business>,

    private readonly notificationsService: NotificationsService,
  ) {}

  // Business owner creates a subscription request
  async create(userId: number, dto: CreateSubscriptionDto) {
    // Find the business owned by the logged-in user
    const business = await this.businessesRepository.findOne({
      where: {
        owner: { id: userId },
        status: BusinessStatus.APPROVED,
      },
    });

    if (!business) {
      throw new NotFoundException('No business found for this account');
    }

    // Find the selected plan
    const plan = await this.plansRepository.findOne({
      where: {
        id: dto.planId,
        isActive: true,
      },
    });

    if (!plan) {
      throw new NotFoundException('Subscription plan not found or inactive');
    }

    // Check if the business already has a pending request for this plan
    const existingPendingSubscription =
      await this.subscriptionsRepository.findOne({
        where: {
          business: { id: business.id },
          plan: { id: plan.id },
          status: SubscriptionStatus.PENDING,
        },
      });

    if (existingPendingSubscription) {
      throw new ConflictException(
        'You already have a pending request for this subscription plan',
      );
    }

    // Create a subscription using the plan's saved values
    const subscription = this.subscriptionsRepository.create({
      business,
      plan,
      status: SubscriptionStatus.PENDING,
      planPrice: Number(plan.price),
      currency: plan.currency,
      discountPercentage: Number(plan.discountPercentage),
      durationInDays: plan.durationInDays,
      startsAt: null,
      endsAt: null,
      rejectionReason: null,
      reviewedAt: null,
      reviewedBy: null,
    });

    return this.subscriptionsRepository.save(subscription);
  }

  // Admin: get all subscription requests
  async findAll() {
    return this.subscriptionsRepository.find({
      relations: {
        business: true,
        plan: true,
        reviewedBy: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // Business owner: get subscriptions belonging to their business
  async findMySubscriptions(userId: number) {
    const business = await this.businessesRepository.findOne({
      where: {
        owner: { id: userId },
        // status: BusinessStatus.APPROVED,
      },
    });

    if (!business) {
      throw new NotFoundException('No business found for this account');
    }

    return this.subscriptionsRepository.find({
      where: {
        business: { id: business.id },
      },
      relations: {
        plan: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // Admin or owning business owner: get one subscription
  async findOne(id: number, userId: number, isAdmin: boolean) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { id },
      relations: {
        business: {
          owner: true,
        },
        plan: true,
        reviewedBy: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }
    // console.log('DEBUG findOne:', {
    //   subscriptionId: subscription.id,
    //   loggedInUserId: userId,
    //   businessId: subscription.business.id,
    //   businessOwnerId: subscription.business.owner?.id,
    //   businessStatus: subscription.business.status,
    //   isAdmin,
    // });
    if (
      !isAdmin &&
      // (
      subscription.business.owner.id !== userId
      // || subscription.business.status !== BusinessStatus.APPROVED)
    ) {
      // return subscription.business;
      throw new ForbiddenException(
        'You are not allowed to view this subscription',
      );
    }

    return subscription;
  }

  // Admin: approve or reject a pending subscription request
  async review(id: number, adminId: number, dto: ReviewSubscriptionDto) {
    const subscription = await this.subscriptionsRepository.findOne({
      where: { id },
      relations: {
        business: {
          owner: true,
        },
        plan: true,
      },
    });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.status !== SubscriptionStatus.PENDING) {
      throw new BadRequestException(
        'Only pending subscriptions can be reviewed',
      );
    }

    if (dto.decision === 'REJECT') {
      if (!dto.rejectionReason?.trim()) {
        throw new BadRequestException('Rejection reason is required');
      }

      subscription.status = SubscriptionStatus.REJECTED;
      subscription.rejectionReason = dto.rejectionReason.trim();
    } else if (dto.decision === 'ACTIVE') {
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.rejectionReason = null;
      const startsAt = new Date();
      const endsAt = new Date(
        startsAt.getTime() + subscription.durationInDays * 24 * 60 * 60 * 1000,
      );

      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.startsAt = startsAt;
      subscription.endsAt = endsAt;
    } else {
      subscription.status = SubscriptionStatus.APPROVED;
      subscription.rejectionReason = null;
    }

    subscription.reviewedAt = new Date();
    subscription.reviewedBy = { id: adminId } as User;

    const savedSubscription =
      await this.subscriptionsRepository.save(subscription);

    // تسجيل الإشعار في قاعدة البيانات + إرساله لحظياً عبر Pusher لصاحب الورشة
    const isApproved = dto.decision === 'APPROVE';

    await this.notificationsService.notifyUser({
      recipientId: subscription.business.owner.id,
      type: NotificationType.SUBSCRIPTION_REVIEWED,
      title: isApproved
        ? 'تمت الموافقة على طلب الاشتراك'
        : 'تم رفض طلب الاشتراك',
      message: isApproved
        ? `تمت الموافقة على اشتراك ورشة "${subscription.business.businessName}" في خطة "${subscription.plan.name}". يرجى إتمام الدفع لتفعيل الاشتراك.`
        : `تم رفض طلب اشتراك ورشة "${subscription.business.businessName}" في خطة "${subscription.plan.name}". السبب: ${savedSubscription.rejectionReason}`,
      referenceType: 'SUBSCRIPTION',
      referenceId: savedSubscription.id,
      metadata: {
        subscriptionId: savedSubscription.id,
        status: savedSubscription.status,
        planId: subscription.plan.id,
        planName: subscription.plan.name,
        planPrice: Number(savedSubscription.planPrice),
        currency: savedSubscription.currency,
        rejectionReason: savedSubscription.rejectionReason,
      },
    });

    return savedSubscription;
  }

  // Admin: approve or reject a pending subscription request
  // async review(id: number, adminId: number, dto: ReviewSubscriptionDto) {
  //   const subscription = await this.subscriptionsRepository.findOne({
  //     where: { id },
  //   });

  //   if (!subscription) {
  //     throw new NotFoundException('Subscription not found');
  //   }

  //   if (subscription.status !== SubscriptionStatus.PENDING) {
  //     throw new BadRequestException(
  //       'Only pending subscriptions can be reviewed',
  //     );
  //   }

  //   if (dto.decision === 'REJECT') {
  //     if (!dto.rejectionReason?.trim()) {
  //       throw new BadRequestException('Rejection reason is required');
  //     }

  //     subscription.status = SubscriptionStatus.REJECTED;
  //     subscription.rejectionReason = dto.rejectionReason.trim();
  //   } else {
  //     subscription.status = SubscriptionStatus.APPROVED;
  //     subscription.rejectionReason = null;
  //   }

  //   subscription.reviewedAt = new Date();
  //   subscription.reviewedBy = { id: adminId } as User;

  //   return this.subscriptionsRepository.save(subscription);
  // }
}
