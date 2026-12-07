
import * as typeorm from 'typeorm';

import { User } from '../../../users/entities/user.entity.js';
import { CustomRequestStatus } from '../../../common/enums/custom-request-status.enum.js';
import { RequestAttachment } from './request-attachment.entity.js';
import { RequestMeasurement } from './request-measurement.entity.js';
import { RequestStatusHistory } from './request-status-history.entity.js';
import { Quotation } from '../../quotations/entities/quotation.entity.js';

@typeorm.Entity({ name: 'custom_requests' })
export class CustomRequest {
    @typeorm.PrimaryGeneratedColumn()
    id: number;

    @typeorm.Column({ type: 'varchar', length: 150 })
    title: string;

    @typeorm.Column({ type: 'text' })
    description: string;

    @typeorm.Column({
        type: 'enum',
        enum: CustomRequestStatus,
        default: CustomRequestStatus.PENDING,
    })
    status: CustomRequestStatus;

    @typeorm.Column({ name: 'admin_notes', type: 'text', nullable: true })
    adminNotes: string | null;

    @typeorm.ManyToOne(() => User, {
        nullable: false,
        onDelete: 'RESTRICT',
    })
    @typeorm.JoinColumn({ name: 'customer_id' })
    customer: typeorm.Relation<User>;

    @typeorm.OneToMany(() => RequestAttachment, (attachment) => attachment.request)
    attachments: typeorm.Relation<RequestAttachment[]>;

    @typeorm.OneToMany(() => RequestMeasurement, (measurement) => measurement.request)
    measurements: typeorm.Relation<RequestMeasurement[]>;

    @typeorm.OneToMany(() => RequestStatusHistory, (history) => history.request)
    statusHistory: typeorm.Relation<RequestStatusHistory[]>;

    @typeorm.OneToMany(() => Quotation, (quotation) => quotation.request)
    quotations: typeorm.Relation<Quotation[]>;

    @typeorm.CreateDateColumn({ name: 'created_at', type: 'datetime' })
    createdAt: Date;

    @typeorm.UpdateDateColumn({ name: 'updated_at', type: 'datetime' })
    updatedAt: Date;
}
