
import * as typeorm from 'typeorm';

import { Product } from './product.entity.js';

@typeorm.Entity({ name: 'product_images' })
export class ProductImage {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ name: 'image_url', type: 'varchar', length: 500 })
  imageUrl: string;

  @typeorm.Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  @typeorm.ManyToOne(() => Product, (product: Product) => product.images, {
  nullable: false,
  onDelete: 'CASCADE',
})
  @typeorm.JoinColumn({ name: 'product_id' })
  product: typeorm.Relation<Product>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
