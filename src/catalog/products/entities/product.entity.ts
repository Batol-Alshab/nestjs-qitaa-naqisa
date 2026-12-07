
import * as typeorm from 'typeorm';

import { Category } from '../../categories/entities/category.entity.js';
import { ProductImage } from './product-image.entity.js';

@typeorm.Entity({ name: 'products' })
export class Product {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ type: 'varchar', length: 150 })
  name: string;

  @typeorm.Column({ type: 'text', nullable: true })
  description: string | null;

  @typeorm.Column({ name: 'base_price', type: 'decimal', precision: 12, scale: 2 })
  basePrice: number;

  @typeorm.Column({ type: 'varchar', length: 100, nullable: true })
  material: string | null;

  @typeorm.Column({ name: 'is_available', type: 'boolean', default: true })
  isAvailable: boolean;

  @typeorm.Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @typeorm.ManyToOne(() => Category, (category) => category.products, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'category_id' })
  category: typeorm.Relation<Category>;

  @typeorm.OneToMany(() => ProductImage, (image) => image.product)
  images: typeorm.Relation<ProductImage[]>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
