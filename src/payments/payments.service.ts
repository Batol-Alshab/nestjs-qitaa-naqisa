import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';

import { Payment } from './entities/payment.entity.js';
import { PaymentTransaction } from './entities/payment-transaction.entity.js';
import { Subscription } from '../subscriptions/entities/subscription.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { User } from '../users/entities/user.entity.js';

import { PaymentMethod } from '../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../common/enums/payment-status.enum.js';
import { PaymentTransactionStatus } from '../common/enums/payment-transaction-status.enum.js';
import { PaymentRefundStatus } from '../common/enums/payment-refund-status.enum.js';
import { SubscriptionStatus } from '../common/enums/subscription-status.enum.js';
import { BusinessStatus } from '../common/enums/business-status.enum.js';
import { OrderStatus } from '../common/enums/order-status.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';

import { CreateOrderPaymentDto } from './dto/create-order-payment.dto.js';
import { SubmitShamCashTransactionDto } from './dto/submit-sham-cash-transaction.dto.js';
import { VerifyPaymentTransactionDto } from './dto/verify-payment-transaction.dto.js';
import { CompleteRefundDto } from './dto/complete-refund.dto.js';
import { ConfirmCodPaymentDto } from './dto/confirm-cod-payment.dto.js';
import { PaymentsQueryDto } from './dto/payments-query.dto.js';
import { CreateSubscriptionPaymentDto } from './dto/create-subscription-payment.dto.js';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentsRepository: Repository<Payment>,

    @InjectRepository(PaymentTransaction)
    private readonly transactionsRepository: Repository<PaymentTransaction>,

    private readonly dataSource: DataSource,
  ) {}

  private toCents(value: number | string): number {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      throw new BadRequestException('Invalid monetary amount');
    }
    return Math.round(num * 100);
  }

  private async runInTransaction<T>(
    work: (manager: EntityManager) => Promise<T>,
    externalManager?: EntityManager,
  ): Promise<T> {
    if (externalManager) {
      return work(externalManager);
    }
    return this.dataSource.transaction(work);
  }

  // المسار 1 (خطوة 4): إنشاء Payment برسوم الاشتراك (تلقائياً عند الموافقة أو عبر الـ API)
  async createSubscriptionPayment(
    subscriptionId: number,
    actor: { userId: number; role: UserRole },
    dto?: CreateSubscriptionPaymentDto,
    externalManager?: EntityManager,
  ) {
    return this.runInTransaction(async (manager) => {
      const subscriptionsRepo = manager.getRepository(Subscription);
      const paymentsRepo = manager.getRepository(Payment);

      const subscription = await subscriptionsRepo.findOne({
        where: { id: subscriptionId },
        relations: {
          business: { owner: true },
          payment: true,
        },
      });

      if (!subscription) {
        throw new NotFoundException('Subscription not found');
      }

      const isPrivileged = actor.role === UserRole.ADMIN;

      if (!isPrivileged) {
        if (subscription.business.owner.id !== actor.userId) {
          throw new ForbiddenException(
            'You are not allowed to create a payment for this subscription',
          );
        }

        if (subscription.business.status !== BusinessStatus.APPROVED) {
          throw new ForbiddenException(
            'Business must be approved before paying for a subscription',
          );
        }
      }

      if (subscription.status !== SubscriptionStatus.APPROVED) {
        throw new BadRequestException(
          'Payment can only be created for approved subscriptions',
        );
      }

      if (subscription.payment) {
        throw new ConflictException(
          'Payment already exists for this subscription',
        );
      }

      if (this.toCents(subscription.planPrice) <= 0) {
        throw new BadRequestException(
          'Subscription plan price must be greater than zero',
        );
      }

      const payment = paymentsRepo.create({
        paymentMethod: PaymentMethod.SHAM_CASH,
        status: PaymentStatus.PENDING,
        amount: Number(subscription.planPrice),
        currency: subscription.currency,
        paidAt: null,
        notes: dto?.notes?.trim() || null,
        order: null,
        subscription,
      });

      return paymentsRepo.save(payment);
    }, externalManager);
  }
  // المسار 1: صاحب الورشة يرسل رقم تحويل Sham Cash لاشتراك مُوافق عليه
  async submitSubscriptionShamCash(
    subscriptionId: number,
    userId: number,
    dto: SubmitShamCashTransactionDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const subscriptionsRepo = manager.getRepository(Subscription);
      const paymentsRepo = manager.getRepository(Payment);
      const transactionsRepo = manager.getRepository(PaymentTransaction);

      const subscription = await subscriptionsRepo.findOne({
        where: { id: subscriptionId },
        relations: {
          business: { owner: true },
          payment: true,
        },
      });

      if (!subscription) {
        throw new NotFoundException('Subscription not found');
      }

      if (subscription.business.owner.id !== userId) {
        throw new ForbiddenException(
          'You are not allowed to pay for this subscription',
        );
      }

      if (subscription.business.status !== BusinessStatus.APPROVED) {
        throw new ForbiddenException(
          'Business must be approved before paying for a subscription',
        );
      }

      if (subscription.status !== SubscriptionStatus.APPROVED) {
        throw new BadRequestException(
          'Only approved subscriptions can accept payment',
        );
      }

      const payment = await paymentsRepo.findOne({
        where: { subscription: { id: subscription.id } },
        relations: { order: true, subscription: true },
      });

      if (!payment || payment.order !== null) {
        throw new NotFoundException('Subscription payment record not found');
      }

      if (payment.paymentMethod !== PaymentMethod.SHAM_CASH) {
        throw new BadRequestException(
          'Subscription payment must use Sham Cash',
        );
      }

      // if (payment.status === PaymentStatus.PAID) {
      //   throw new ConflictException('Subscription payment is already paid');
      // }

      // if (payment.status === PaymentStatus.PROCESSING) {
      //   throw new ConflictException(
      //     'A transfer is already pending verification for this payment',
      //   );
      // }

      // if (
      //   payment.status !== PaymentStatus.PENDING &&
      //   payment.status !== PaymentStatus.FAILED
      // ) {
      //   throw new BadRequestException(
      //     'Payment cannot accept transfers in its current status',
      //   );
      // }

      // const existingPendingTx = await transactionsRepo.findOne({
      //   where: {
      //     payment: { id: payment.id },
      //     status: PaymentTransactionStatus.PENDING,
      //   },
      // });

      // if (existingPendingTx) {
      //   throw new ConflictException(
      //     'A transfer is already pending verification for this payment',
      //   );
      // }

      const duplicateRef = await transactionsRepo.findOne({
        where: { providerReference: dto.providerReference },
      });

      if (duplicateRef) {
        throw new ConflictException(
          'This transfer reference has already been submitted',
        );
      }

      const transaction = transactionsRepo.create({
        payment,
        providerReference: dto.providerReference,
        verifiedAmount: null,
        status: PaymentTransactionStatus.PENDING,
        failureReason: null,
        reviewedAt: null,
        reviewedBy: null,
        refundAmount: 0,
        refundStatus: PaymentRefundStatus.NONE,
        refundedAt: null,
        notes: dto.notes?.trim() || null,
      });

      const savedTransaction = await transactionsRepo.save(transaction);

      if (payment.status === PaymentStatus.PENDING) {
        payment.status = PaymentStatus.PROCESSING;
        await paymentsRepo.save(payment);
      }

      return {
        message: 'Subscription Sham Cash transfer submitted for verification',
        paymentId: payment.id,
        paymentStatus: payment.status,
        transaction: savedTransaction,
      };
    });
  }

  // المسار 2 (خطوة 2): إنشاء Payment مرتبط بالطلبية
  async createOrderPayment(
    orderId: number,
    userId: number,
    dto: CreateOrderPaymentDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const ordersRepo = manager.getRepository(Order);
      const paymentsRepo = manager.getRepository(Payment);

      const order = await ordersRepo.findOne({
        where: { id: orderId },
        relations: { customer: true, payment: true },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.customer.id !== userId) {
        throw new ForbiddenException(
          'You are not allowed to create a payment for this order',
        );
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException(
          'Payment can only be created for pending orders',
        );
      }

      if (order.payment) {
        throw new ConflictException('Payment already exists for this order');
      }

      if (this.toCents(order.totalAmount) <= 0) {
        throw new BadRequestException(
          'Order total amount must be greater than zero',
        );
      }

      const payment = paymentsRepo.create({
        paymentMethod: dto.paymentMethod,
        status: PaymentStatus.PENDING,
        amount: Number(order.totalAmount),
        currency: order.currency,
        paidAt: null,
        notes: dto.notes?.trim() || null,
        order,
        subscription: null,
      });

      return paymentsRepo.save(payment);
    });
  }

  // المسار 2 (خطوة 3): صاحب الطلب يرسل رقم تحويل Sham Cash
  async submitOrderShamCash(
    orderId: number,
    userId: number,
    dto: SubmitShamCashTransactionDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const ordersRepo = manager.getRepository(Order);
      const paymentsRepo = manager.getRepository(Payment);
      const transactionsRepo = manager.getRepository(PaymentTransaction);

      const order = await ordersRepo.findOne({
        where: { id: orderId },
        relations: { customer: true },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.customer.id !== userId) {
        throw new ForbiddenException(
          'You are not allowed to pay for this order',
        );
      }

      if (order.status !== OrderStatus.PENDING) {
        throw new BadRequestException(
          'Transfers can only be submitted for pending orders',
        );
      }

      const payment = await paymentsRepo.findOne({
        where: { order: { id: order.id } },
        relations: { order: true, subscription: true },
      });

      if (!payment || payment.subscription !== null) {
        throw new NotFoundException('Order payment record not found');
      }

      if (payment.paymentMethod !== PaymentMethod.SHAM_CASH) {
        throw new BadRequestException(
          'This order payment does not use Sham Cash',
        );
      }

      // if (payment.status === PaymentStatus.PAID) {
      //   throw new ConflictException('Order payment is already paid');
      // }

      // if (payment.status === PaymentStatus.PROCESSING) {
      //   throw new ConflictException(
      //     'A transfer is already pending verification for this payment',
      //   );
      // }

      // if (
      //   payment.status !== PaymentStatus.PENDING &&
      //   payment.status !== PaymentStatus.FAILED
      // ) {
      //   throw new BadRequestException(
      //     'Payment cannot accept transfers in its current status',
      //   );
      // }

      // const existingPendingTx = await transactionsRepo.findOne({
      //   where: {
      //     payment: { id: payment.id },
      //     status: PaymentTransactionStatus.PENDING,
      //   },
      // });

      // if (existingPendingTx) {
      //   throw new ConflictException(
      //     'A transfer is already pending verification for this payment',
      //   );
      // }

      const duplicateRef = await transactionsRepo.findOne({
        where: { providerReference: dto.providerReference },
      });

      if (duplicateRef) {
        throw new ConflictException(
          'This transfer reference has already been submitted',
        );
      }

      const transaction = transactionsRepo.create({
        payment,
        providerReference: dto.providerReference,
        verifiedAmount: null,
        status: PaymentTransactionStatus.PENDING,
        failureReason: null,
        reviewedAt: null,
        reviewedBy: null,
        refundAmount: 0,
        refundStatus: PaymentRefundStatus.NONE,
        refundedAt: null,
        notes: dto.notes?.trim() || null,
      });

      const savedTransaction = await transactionsRepo.save(transaction);

      payment.status = PaymentStatus.PROCESSING;
      await paymentsRepo.save(payment);

      return {
        message: 'Order Sham Cash transfer submitted for verification',
        paymentId: payment.id,
        paymentStatus: payment.status,
        transaction: savedTransaction,
      };
    });
  }

  // تأكيد الدفع عند الاستلام للطلبية ( الأدمن)
  async confirmCashOnDelivery(orderId: number, dto: ConfirmCodPaymentDto) {
    return this.dataSource.transaction(async (manager) => {
      const ordersRepo = manager.getRepository(Order);
      const paymentsRepo = manager.getRepository(Payment);

      const order = await ordersRepo.findOne({
        where: { id: orderId },
      });

      if (!order) {
        throw new NotFoundException('Order not found');
      }

      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException(
          'Cannot confirm payment for a cancelled order',
        );
      }

      const payment = await paymentsRepo.findOne({
        where: { order: { id: order.id } },
        relations: { order: true, subscription: true },
      });

      if (!payment || payment.subscription !== null) {
        throw new NotFoundException('Order payment record not found');
      }

      if (payment.paymentMethod !== PaymentMethod.CASH_ON_DELIVERY) {
        throw new BadRequestException(
          'This order payment is not Cash on Delivery',
        );
      }

      if (payment.status === PaymentStatus.PAID) {
        throw new ConflictException('Order payment is already paid');
      }

      if (payment.status !== PaymentStatus.PENDING) {
        throw new BadRequestException(
          'Payment cannot be confirmed in its current status',
        );
      }

      payment.status = PaymentStatus.PAID;
      payment.paidAt = new Date();
      if (dto.notes?.trim()) {
        payment.notes = dto.notes.trim();
      }

      const savedPayment = await paymentsRepo.save(payment);

      if (order.status === OrderStatus.PENDING) {
        order.status = OrderStatus.CONFIRMED;
        await ordersRepo.save(order);
      }

      return savedPayment;
    });
  }

  // التحقق المالي المشترك لتحويل Sham Cash (مقارنة المبلغ تلقائياً + متابعة المسار المناسب)
  async verifyTransaction(
    transactionId: number,
    reviewerId: number,
    dto: VerifyPaymentTransactionDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const transactionsRepo = manager.getRepository(PaymentTransaction);
      const paymentsRepo = manager.getRepository(Payment);
      const subscriptionsRepo = manager.getRepository(Subscription);
      const ordersRepo = manager.getRepository(Order);

      const transaction = await transactionsRepo.findOne({
        where: { id: transactionId },
        relations: {
          payment: {
            subscription: true,
            order: true,
          },
        },
      });

      if (!transaction) {
        throw new NotFoundException('Payment transaction not found');
      }

      if (transaction.status !== PaymentTransactionStatus.PENDING) {
        throw new BadRequestException(
          'Only pending transactions can be verified',
        );
      }

      const payment = transaction.payment;

      if (payment.paymentMethod !== PaymentMethod.SHAM_CASH) {
        throw new BadRequestException(
          'Only Sham Cash payments can be verified through transactions',
        );
      }

      // if (payment.status !== PaymentStatus.PROCESSING) {
      //   throw new BadRequestException('Payment is not in PROCESSING status');
      // }

      const hasSubscription = payment.subscription !== null;
      const hasOrder = payment.order !== null;
      if (hasSubscription === hasOrder) {
        throw new BadRequestException('Invalid payment target configuration');
      }

      const expectedCents = this.toCents(payment.amount);
      const verifiedCents = this.toCents(dto.verifiedAmount);

      transaction.verifiedAmount = dto.verifiedAmount;
      transaction.currency = dto.currency;
      transaction.reviewedAt = new Date();
      transaction.reviewedBy = { id: reviewerId } as User;
      transaction.notes = dto.notes?.trim() || null;

      // عدم تطابق المبلغ (أقل أو أكثر من المطلوب) => رفض + تسجيل استرداد يدوي
      if (verifiedCents !== expectedCents) {
        transaction.status = PaymentTransactionStatus.REJECTED;
        transaction.failureReason =
          dto.notes?.trim() ||
          `Amount mismatch: expected ${Number(payment.amount).toFixed(2)} ${payment.currency}, verified ${dto.verifiedAmount.toFixed(2)} ${payment.currency}`;

        if (verifiedCents > 0) {
          transaction.refundAmount = dto.verifiedAmount;
          transaction.refundStatus = PaymentRefundStatus.PENDING;
        } else {
          transaction.refundAmount = 0;
          transaction.refundStatus = PaymentRefundStatus.NONE;
        }

        payment.status = PaymentStatus.FAILED;

        const savedTransaction = await transactionsRepo.save(transaction);
        const savedPayment = await paymentsRepo.save(payment);

        return {
          matched: false,
          message:
            verifiedCents > 0
              ? 'Transfer rejected due to amount mismatch; manual refund is pending'
              : 'Transfer rejected due to zero verified amount',
          paymentStatus: savedPayment.status,
          transaction: savedTransaction,
        };
      }

      // تطابق المبلغ تماماً => PAID ومتابعة مسار الاشتراك أو الطلبية
      transaction.status = PaymentTransactionStatus.APPROVED;
      transaction.failureReason = null;
      transaction.refundAmount = 0;
      transaction.refundStatus = PaymentRefundStatus.NONE;

      payment.status = PaymentStatus.PAID;
      payment.paidAt = new Date();

      const savedTransaction = await transactionsRepo.save(transaction);
      const savedPayment = await paymentsRepo.save(payment);

      if (payment.subscription) {
        const subscription = payment.subscription;

        if (subscription.status !== SubscriptionStatus.APPROVED) {
          throw new BadRequestException(
            'Subscription must be APPROVED to activate',
          );
        }

        const startsAt = new Date();
        const endsAt = new Date(
          startsAt.getTime() +
            subscription.durationInDays * 24 * 60 * 60 * 1000,
        );

        subscription.status = SubscriptionStatus.ACTIVE;
        subscription.startsAt = startsAt;
        subscription.endsAt = endsAt;

        await subscriptionsRepo.save(subscription);
      } else if (payment.order) {
        const order = payment.order;

        if (order.status !== OrderStatus.PENDING) {
          throw new BadRequestException(
            'Order must be PENDING to confirm after payment',
          );
        }

        order.status = OrderStatus.CONFIRMED;
        await ordersRepo.save(order);
      }

      return {
        matched: true,
        message: 'Payment verified and confirmed successfully',
        paymentStatus: savedPayment.status,
        transaction: savedTransaction,
      };
    });
  }

  // إتمام الاسترداد اليدوي للمعاملات المرفوضة
  async completeRefund(transactionId: number, dto: CompleteRefundDto) {
    return this.dataSource.transaction(async (manager) => {
      const transactionsRepo = manager.getRepository(PaymentTransaction);

      const transaction = await transactionsRepo.findOne({
        where: { id: transactionId },
      });

      if (!transaction) {
        throw new NotFoundException('Payment transaction not found');
      }

      if (transaction.status !== PaymentTransactionStatus.REJECTED) {
        throw new BadRequestException(
          'Refunds can only be completed for rejected transactions',
        );
      }

      if (transaction.refundStatus !== PaymentRefundStatus.PENDING) {
        throw new BadRequestException(
          'This transaction does not have a pending refund',
        );
      }

      if (this.toCents(transaction.refundAmount) <= 0) {
        throw new BadRequestException(
          'Refund amount must be greater than zero',
        );
      }

      transaction.refundStatus = PaymentRefundStatus.REFUNDED;
      transaction.refundedAt = new Date();
      if (dto.notes?.trim()) {
        transaction.notes = dto.notes.trim();
      }

      return transactionsRepo.save(transaction);
    });
  }

  // استعراض المدفوعات (الأدمن)
  async findAll(query: PaymentsQueryDto) {
    const qb = this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.order', 'order')
      .leftJoinAndSelect('payment.subscription', 'subscription')
      .leftJoinAndSelect('payment.transactions', 'transactions')
      .orderBy('payment.createdAt', 'DESC');

    if (query.status) {
      qb.andWhere('payment.status = :status', { status: query.status });
    }

    if (query.targetType === 'SUBSCRIPTION') {
      qb.andWhere('subscription.id IS NOT NULL');
    } else if (query.targetType === 'ORDER') {
      qb.andWhere('order.id IS NOT NULL');
    }

    return qb.getMany();
  }

  async findPendingTransactions() {
    return this.transactionsRepository.find({
      where: { status: PaymentTransactionStatus.PENDING },
      relations: {
        payment: {
          subscription: true,
          order: true,
        },
      },
      order: { createdAt: 'ASC' },
    });
  }

  async findPendingRefunds() {
    return this.transactionsRepository.find({
      where: {
        status: PaymentTransactionStatus.REJECTED,
        refundStatus: PaymentRefundStatus.PENDING,
      },
      relations: {
        payment: {
          subscription: true,
          order: true,
        },
      },
      order: { reviewedAt: 'ASC' },
    });
  }

  async findMyPayments(userId: number) {
    return this.paymentsRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.order', 'order')
      .leftJoin('order.customer', 'orderCustomer')
      .leftJoinAndSelect('payment.subscription', 'subscription')
      .leftJoin('subscription.business', 'business')
      .leftJoin('business.owner', 'businessOwner')
      .leftJoinAndSelect('payment.transactions', 'transactions')
      .where('orderCustomer.id = :userId OR businessOwner.id = :userId', {
        userId,
      })
      .orderBy('payment.createdAt', 'DESC')
      .getMany();
  }

  async findOne(id: number, userId: number, role: UserRole) {
    const payment = await this.paymentsRepository.findOne({
      where: { id },
      relations: {
        order: { customer: true },
        subscription: { business: { owner: true } },
        transactions: true,
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    const isPrivileged = role === UserRole.ADMIN;

    if (!isPrivileged) {
      const isOrderOwner = payment.order?.customer?.id === userId;
      const isSubscriptionOwner =
        payment.subscription?.business?.owner?.id === userId;

      if (!isOrderOwner && !isSubscriptionOwner) {
        throw new ForbiddenException(
          'You are not allowed to view this payment',
        );
      }
    }

    return payment;
  }
}
