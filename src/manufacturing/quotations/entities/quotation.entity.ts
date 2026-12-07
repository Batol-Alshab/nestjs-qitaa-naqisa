
import * as typeorm from 'typeorm';

import { CustomRequest } from '../../requests/entities/custom-request.entity.js';
import { User } from '../../../users/entities/user.entity.js';
import { QuotationStatus } from '../../../common/enums/quotation-status.enum.js';

@typeorm.Entity({ name: 'quotations' })
@typeorm.Unique(['request', 'version'])
export class Quotation {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ type: 'int' })
  version: number;

  @typeorm.Column({ type: 'decimal', precision: 12, scale: 2 })
  price: number;

  @typeorm.Column({ type: 'varchar', length: 100 })
  material: string;

  @typeorm.Column({ name: 'estimated_duration', type: 'int' })
  estimatedDuration: number;

  @typeorm.Column({
    name: 'duration_unit',
    type: 'enum',
    enum: ['HOURS', 'DAYS'],
    default: 'DAYS',
  })
  durationUnit: 'HOURS' | 'DAYS';

  @typeorm.Column({ type: 'text', nullable: true })
  description: string | null;

  @typeorm.Column({
    type: 'enum',
    enum: QuotationStatus,
    default: QuotationStatus.PENDING,
  })
  status: QuotationStatus;

  @typeorm.Column({ name: 'valid_until', type: 'datetime', nullable: true })
  validUntil: Date | null;

  @typeorm.Column({ name: 'responded_at', type: 'datetime', nullable: true })
  respondedAt: Date | null;

@typeorm.ManyToOne(() => CustomRequest, (request) => request.quotations, {
  onDelete: 'RESTRICT',
  nullable: false,
})
@typeorm.JoinColumn({ name: 'request_id' })
request: typeorm.Relation<CustomRequest>;

@typeorm.ManyToOne(() => User, {
  onDelete: 'RESTRICT',
  nullable: false,
})
@typeorm.JoinColumn({ name: 'created_by' })
createdBy: typeorm.Relation<User>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
