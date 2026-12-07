
import * as typeorm from 'typeorm';

import { Order } from './order.entity.js';
import { Product } from '../../catalog/products/entities/product.entity.js';
import { CustomRequest } from '../../manufacturing/requests/entities/custom-request.entity.js';


@typeorm.Entity({ name: 'order_items' })
@typeorm.Check(
  'CHK_order_items_one_source',
  '(product_id IS NOT NULL AND custom_request_id IS NULL) OR (product_id IS NULL AND custom_request_id IS NOT NULL)',
)
export class OrderItem {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  // اسم المنتج أو القطعة وقت إنشاء الطلب
  @typeorm.Column({ name: 'item_name', type: 'varchar', length: 200 })
  itemName: string;

  // السعر الأصلي للوحدة وقت الشراء
  @typeorm.Column({ name: 'unit_price', type: 'decimal', precision: 12, scale: 2 })
  unitPrice: number;

  @typeorm.Column({ type: 'int', default: 1 })
  quantity: number;

  // نسبة الخصم التي طُبقت وقت الشراء
  @typeorm.Column({
    name: 'discount_percentage',
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
  })
  discountPercentage: number;

  // قيمة الخصم الإجمالية على هذا العنصر
  @typeorm.Column({
    name: 'discount_amount',
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
  })
  discountAmount: number;

  // السعر النهائي للعنصر بعد الخصم
  @typeorm.Column({ name: 'total_price', type: 'decimal', precision: 12, scale: 2 })
  totalPrice: number;

  @typeorm.ManyToOne(() => Order, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'order_id' })
  order: typeorm.Relation<Order>;

  @typeorm.ManyToOne(() => Product, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'product_id' })
  product: typeorm.Relation<Product> | null;

  @typeorm.OneToOne(() => CustomRequest, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'custom_request_id' })
  customRequest: typeorm.Relation<CustomRequest> | null;
}
