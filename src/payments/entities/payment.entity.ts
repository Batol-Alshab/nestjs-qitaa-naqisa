
import * as typeorm from 'typeorm';

import { Order } from '../../orders/entities/order.entity.js';
import { PaymentMethod } from '../../common/enums/payment-method.enum.js';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';
import { PaymentTransaction } from './payment-transaction.entity.js';
import { Subscription } from '../../subscriptions/entities/subscription.entity.js';

@typeorm.Entity({ name: 'payments' })
@typeorm.Check(
  'CHK_payments_one_target',
  '(order_id IS NOT NULL AND subscription_id IS NULL) OR (order_id IS NULL AND subscription_id IS NOT NULL)',
)
export class Payment {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
  })
  paymentMethod: PaymentMethod;

  @typeorm.Column({
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  status: PaymentStatus;

  @typeorm.Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  amount: number;

  @typeorm.Column({ type: 'varchar', length: 3 })
  currency: string;

  @typeorm.Column({
    name: 'paid_at',
    type: 'datetime',
    nullable: true,
  })
  paidAt: Date | null;

  @typeorm.Column({ type: 'text', nullable: true })
  notes: string | null;

  @typeorm.OneToOne(() => Order, (order) => order.payment, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'order_id' })
  order: typeorm.Relation<Order> | null;

  @typeorm.OneToOne(
    () => Subscription,
    (subscription) => subscription.payment,
    {
      nullable: true,
      onDelete: 'RESTRICT',
    },
  )
  @typeorm.JoinColumn({ name: 'subscription_id' })
  subscription: typeorm.Relation<Subscription> | null;

  @typeorm.CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
  })
  createdAt: Date;

  @typeorm.UpdateDateColumn({
    name: 'updated_at',
    type: 'datetime',
  })
  updatedAt: Date;

  @typeorm.OneToMany(
    () => PaymentTransaction,
    (transaction) => transaction.payment,
  )
  transactions: typeorm.Relation<PaymentTransaction[]>;
}
