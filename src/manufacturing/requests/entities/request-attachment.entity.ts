
import * as typeorm from 'typeorm';

import { CustomRequest } from './custom-request.entity.js';
import { RequestAttachmentType } from '../../../common/enums/request-attachment-type.enum.js';

@typeorm.Entity({ name: 'request_attachments' })
export class RequestAttachment {
  @typeorm.PrimaryGeneratedColumn()
  id: number;

  @typeorm.Column({ name: 'file_url', type: 'varchar', length: 500 })
  fileUrl: string;

  @typeorm.Column({
    name: 'file_type',
    type: 'enum',
    enum: RequestAttachmentType,
    default: RequestAttachmentType.CUSTOMER_UPLOAD,
  })
  fileType: RequestAttachmentType;

  @typeorm.Column({ type: 'varchar', length: 255, nullable: true })
  description: string | null;

  @typeorm.ManyToOne(() => CustomRequest, (request) => request.attachments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @typeorm.JoinColumn({ name: 'request_id' })
  request: typeorm.Relation<CustomRequest>;

  @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
