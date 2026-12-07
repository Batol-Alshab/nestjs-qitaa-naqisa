import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Notification } from './entities/notification.entity.js';
import { User } from '../users/entities/user.entity.js';
import { NotificationType } from '../common/enums/notification-type.enum.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { PusherService } from './pusher.service.js';
import { NotificationsQueryDto } from './dto/notifications-query.dto.js';

export interface SendNotificationPayload {
  recipientId: number;
  type: NotificationType;
  title: string;
  message: string;
  referenceType?: string | null;
  referenceId?: number | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationsRepository: Repository<Notification>,

    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    private readonly pusherService: PusherService,
  ) {}

  // حفظ الإشعار في قاعدة البيانات وإرساله لحظياً عبر Pusher
  async notifyUser(payload: SendNotificationPayload): Promise<Notification> {
    const notification = this.notificationsRepository.create({
      recipient: { id: payload.recipientId } as User,
      type: payload.type,
      title: payload.title,
      message: payload.message,
      referenceType: payload.referenceType ?? null,
      referenceId: payload.referenceId ?? null,
      metadata: payload.metadata ?? null,
      isRead: false,
      readAt: null,
    });

    const saved = await this.notificationsRepository.save(notification);

    await this.pusherService.trigger(
      this.pusherService.getUserChannel(payload.recipientId),
      'notification:new',
      {
        id: saved.id,
        type: saved.type,
        title: saved.title,
        message: saved.message,
        referenceType: saved.referenceType,
        referenceId: saved.referenceId,
        metadata: saved.metadata,
        isRead: saved.isRead,
        createdAt: saved.createdAt,
      },
    );

    return saved;
  }

  // إرسال إشعار لجميع المدراء الفعّالين
  async notifyAdmins(
    payload: Omit<SendNotificationPayload, 'recipientId'>,
  ): Promise<void> {
    const admins = await this.usersRepository.find({
      where: {
        role: UserRole.ADMIN,
        isActive: true,
      },
      select: { id: true },
    });

    await Promise.allSettled(
      admins.map((admin) =>
        this.notifyUser({
          ...payload,
          recipientId: admin.id,
        }),
      ),
    );
  }

  async findMyNotifications(userId: number, query: NotificationsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where = {
      recipient: { id: userId },
      ...(query.isRead !== undefined ? { isRead: query.isRead } : {}),
    };

    const [items, total] = await this.notificationsRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const unreadCount = await this.notificationsRepository.count({
      where: {
        recipient: { id: userId },
        isRead: false,
      },
    });

    return {
      total,
      unreadCount,
      page,
      limit,
      notifications: items,
    };
  }

  async getUnreadCount(userId: number) {
    const unreadCount = await this.notificationsRepository.count({
      where: {
        recipient: { id: userId },
        isRead: false,
      },
    });

    return { unreadCount };
  }

  async markAsRead(id: number, userId: number) {
    const notification = await this.notificationsRepository.findOne({
      where: {
        id,
        recipient: { id: userId },
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    if (!notification.isRead) {
      notification.isRead = true;
      notification.readAt = new Date();
      await this.notificationsRepository.save(notification);
    }

    return notification;
  }

  async markAllAsRead(userId: number) {
    await this.notificationsRepository.update(
      {
        recipient: { id: userId },
        isRead: false,
      },
      {
        isRead: true,
        readAt: new Date(),
      },
    );

    return { message: 'All notifications marked as read' };
  }

  authorizePusherChannel(
    userId: number,
    socketId: string,
    channelName: string,
  ) {
    const expectedChannel = this.pusherService.getUserChannel(userId);

    if (channelName !== expectedChannel) {
      throw new ForbiddenException(
        'You are not allowed to subscribe to this channel',
      );
    }

    return this.pusherService.authorizeChannel(socketId, channelName);
  }
}