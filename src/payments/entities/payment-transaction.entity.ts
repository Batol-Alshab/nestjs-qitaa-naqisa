import * as typeorm from 'typeorm';

import { Payment } from './payment.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { PaymentTransactionStatus } from '../../common/enums/payment-transaction-status.enum.js';
import { PaymentRefundStatus } from '../../common/enums/payment-refund-status.enum.js';

@typeorm.Entity({ name: 'payment_transactions' })
@typeorm.Index(
  'UQ_payment_transactions_provider_reference',
  ['providerReference'],
  { unique: true },
)
export class PaymentTransaction {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  // رقم عملية Sham Cash الذي أرسله صاحب الورشة
  @typeorm.Column({
    name: 'provider_reference',
    type: 'varchar',
    length: 150,
  })
  providerReference: string;

  // المبلغ الفعلي الذي أدخله الأدمن بعد التحقق
  @typeorm.Column({
    name: 'verified_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    nullable: true,
  })
  verifiedAmount: number | null;

  @typeorm.Column({ type: 'varchar', length: 3, nullable: true })
  currency: string;

  @typeorm.Column({
    type: 'enum',
    enum: PaymentTransactionStatus,
    default: PaymentTransactionStatus.PENDING,
  })
  status: PaymentTransactionStatus;

  @typeorm.Column({
    name: 'failure_reason',
    type: 'text',
    nullable: true,
  })
  failureReason: string | null;

  @typeorm.Column({
    name: 'reviewed_at',
    type: 'datetime',
    nullable: true,
  })
  reviewedAt: Date | null;

  @typeorm.ManyToOne(() => User, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'reviewed_by' })
  reviewedBy: typeorm.Relation<User> | null;

  @typeorm.Column({
    name: 'refund_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  refundAmount: number;

  @typeorm.Column({
    name: 'refund_status',
    type: 'enum',
    enum: PaymentRefundStatus,
    default: PaymentRefundStatus.NONE,
  })
  refundStatus: PaymentRefundStatus;

  @typeorm.Column({
    name: 'refunded_at',
    type: 'datetime',
    nullable: true,
  })
  refundedAt: Date | null;

  @typeorm.Column({ type: 'text', nullable: true })
  notes: string | null;

  @typeorm.ManyToOne(() => Payment, (payment) => payment.transactions, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'payment_id' })
  payment: typeorm.Relation<Payment>;

  @typeorm.CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
  })
  createdAt: Date;
}
