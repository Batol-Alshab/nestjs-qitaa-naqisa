
import * as typeorm from 'typeorm';

import { Product } from '../../products/entities/product.entity.js';

@typeorm.Entity({ name: 'categories' })
export class Category {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  @typeorm.Column({ type: 'text', nullable: true })
  description: string | null;

  @typeorm.Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @typeorm.OneToMany(() => Product, (product) => product.category)
  products: typeorm.Relation<Product[]>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;

  @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
  updatedAt: Date;
}
