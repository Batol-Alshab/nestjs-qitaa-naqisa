import * as typeorm from 'typeorm';

import { Business } from '../../businesses/entities/business.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { SubscriptionPlan } from './subscription-plan.entity.js';
import { SubscriptionStatus } from '../../common/enums/subscription-status.enum.js';
import { Payment } from '../../payments/entities/payment.entity.js';

@typeorm.Entity({ name: 'subscriptions' })
export class Subscription {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({
    type: 'enum',
    enum: SubscriptionStatus,
    default: SubscriptionStatus.PENDING,
  })
  status: SubscriptionStatus;

  // نسخة من شروط الخطة وقت تقديم طلب الاشتراك
  @typeorm.Column({
    name: 'plan_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  planPrice: number;

  @typeorm.Column({ type: 'varchar', length: 3 })
  currency: string;

  @typeorm.Column({
    name: 'discount_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  discountPercentage: number;

  @typeorm.Column({ name: 'duration_in_days', type: 'int' })
  durationInDays: number;

  @typeorm.Column({ name: 'starts_at', type: 'datetime', nullable: true })
  startsAt: Date | null;

  @typeorm.Column({ name: 'ends_at', type: 'datetime', nullable: true })
  endsAt: Date | null;

  @typeorm.Column({
    name: 'rejection_reason',
    type: 'text',
    nullable: true,
  })
  rejectionReason: string | null;

  @typeorm.Column({ name: 'reviewed_at', type: 'datetime', nullable: true })
  reviewedAt: Date | null;

  @typeorm.ManyToOne(() => Business, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'business_id' })
  business: typeorm.Relation<Business>;

  @typeorm.ManyToOne(() => SubscriptionPlan, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'plan_id' })
  plan: typeorm.Relation<SubscriptionPlan>;

  @typeorm.ManyToOne(() => User, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'reviewed_by' })
  reviewedBy: typeorm.Relation<User> | null;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;

  // @typeorm.OneToMany(() => Payment, (payment) => payment.subscription)
  // payments: typeorm.Relation<Payment[]>;

  @typeorm.OneToOne(() => Payment, (payment) => payment.subscription)
  payment: typeorm.Relation<Payment> | null;
}
