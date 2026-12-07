import * as typeorm from 'typeorm';

import { User } from '../../users/entities/user.entity.js';
import { Business } from '../../businesses/entities/business.entity.js';
import { Quotation } from '../../manufacturing/quotations/entities/quotation.entity.js';

import { OrderType } from '../../common/enums/order-type.enum.js';
import { OrderStatus } from '../../common/enums/order-status.enum.js';
import { OrderItem } from './order-item.entity.js';
import { Payment } from '../../payments/entities/payment.entity.js';

@typeorm.Entity({ name: 'orders' })
export class Order {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({
    name: 'order_number',
    type: 'varchar',
    length: 30,
    unique: true,
  })
  orderNumber: string;

  @typeorm.Column({
    name: 'order_type',
    type: 'enum',
    enum: OrderType,
  })
  orderType: OrderType;

  @typeorm.Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @typeorm.Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: number;

  @typeorm.Column({
    name: 'discount_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  discountAmount: number;

  @typeorm.Column({
    name: 'total_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  totalAmount: number;

  @typeorm.Column({ type: 'varchar', length: 3 })
  currency: string;

  @typeorm.Column({ name: 'delivery_address', type: 'text', nullable: true })
  deliveryAddress: string | null;

  @typeorm.Column({ type: 'text', nullable: true })
  notes: string | null;

  @typeorm.ManyToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'customer_id' })
  customer: typeorm.Relation<User>;

  @typeorm.ManyToOne(() => Business, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'business_id' })
  business: typeorm.Relation<Business> | null;

  @typeorm.OneToOne(() => Quotation, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'quotation_id' })
  quotation: typeorm.Relation<Quotation> | null;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;

  @typeorm.OneToMany(() => OrderItem, (item) => item.order)
  items: typeorm.Relation<OrderItem[]>;

  // @typeorm.OneToMany(() => Payment, (payment) => payment.order)
  // payments: typeorm.Relation<Payment[]>;

  @typeorm.OneToOne(() => Payment, (payment) => payment.order)
  payment: typeorm.Relation<Payment> | null;
}
