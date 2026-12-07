
import * as typeorm from 'typeorm';

import { Subscription } from './subscription.entity.js';

@typeorm.Entity({ name: 'subscription_plans' })
export class SubscriptionPlan {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @typeorm.Column({ type: 'text', nullable: true })
  description: string | null;

  @typeorm.Column({ type: 'decimal', precision: 12, scale: 2 })
  price: number;

  @typeorm.Column({ type: 'varchar', length: 3 })
  currency: string;

  @typeorm.Column({ name: 'duration_in_days', type: 'int' })
  durationInDays: number;

  @typeorm.Column({
    name: 'discount_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
  })
  discountPercentage: number;

  @typeorm.Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @typeorm.OneToMany(() => Subscription, (subscription) => subscription.plan)
  subscriptions: typeorm.Relation<Subscription[]>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
