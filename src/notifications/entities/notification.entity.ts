import * as typeorm from 'typeorm';

import { User } from '../../users/entities/user.entity.js';
import { NotificationType } from '../../common/enums/notification-type.enum.js';

@typeorm.Entity({ name: 'notifications' })
@typeorm.Index('IDX_notifications_recipient_read_created', [
  'recipient',
  'isRead',
  'createdAt',
])
export class Notification {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.ManyToOne(() => User, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'recipient_id' })
  recipient: typeorm.Relation<User>;

  @typeorm.Column({
    type: 'enum',
    enum: NotificationType,
  })
  type: NotificationType;

  @typeorm.Column({ type: 'varchar', length: 150 })
  title: string;

  @typeorm.Column({ type: 'text' })
  message: string;

  @typeorm.Column({
    name: 'reference_type',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  referenceType: string | null;

  @typeorm.Column({
    name: 'reference_id',
    type: 'int',
    nullable: true,
  })
  referenceId: number | null;

  @typeorm.Column({
    type: 'json',
    nullable: true,
  })
  metadata: Record<string, unknown> | null;

  @typeorm.Column({
    name: 'is_read',
    type: 'boolean',
    default: false,
  })
  isRead: boolean;

  @typeorm.Column({
    name: 'read_at',
    type: 'datetime',
    nullable: true,
  })
  readAt: Date | null;

  @typeorm.CreateDateColumn({
    name: 'created_at',
    type: 'datetime',
  })
  createdAt: Date;
}