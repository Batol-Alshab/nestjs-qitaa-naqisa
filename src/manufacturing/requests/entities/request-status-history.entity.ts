
import * as typeorm from 'typeorm';

import { User } from '../../../users/entities/user.entity.js';
import { CustomRequest } from './custom-request.entity.js';
import { CustomRequestStatus } from '../../../common/enums/custom-request-status.enum.js';

@typeorm.Entity({ name: 'request_status_history' })
export class RequestStatusHistory {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({
    name: 'old_status',
    type: 'enum',
    enum: CustomRequestStatus,
    nullable: true,
  })
  oldStatus: CustomRequestStatus | null;

  @typeorm.Column({
    name: 'new_status',
    type: 'enum',
    enum: CustomRequestStatus,
  })
  newStatus: CustomRequestStatus;

  @typeorm.Column({ type: 'text', nullable: true })
  note: string | null;

  @typeorm.ManyToOne(() => CustomRequest, (request) => request.statusHistory, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'request_id' })
  request: typeorm.Relation<CustomRequest>;

  @typeorm.ManyToOne(() => User, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @typeorm.JoinColumn({ name: 'changed_by' })
  changedBy: typeorm.Relation<User>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
