
import * as typeorm from 'typeorm';

import { CustomRequest } from './custom-request.entity.js';

@typeorm.Entity({ name: 'request_measurements' })
export class RequestMeasurement {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ type: 'varchar', length: 100 })
  name: string;

  @typeorm.Column({ type: 'decimal', precision: 10, scale: 2 })
  value: number;

  @typeorm.Column({ type: 'varchar', length: 30 })
  unit: string;

  @typeorm.ManyToOne(() => CustomRequest, (request) => request.measurements, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'request_id' })
  request: typeorm.Relation<CustomRequest>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
