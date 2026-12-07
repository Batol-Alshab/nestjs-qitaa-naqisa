import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Pusher from 'pusher';

@Injectable()
export class PusherService {
  private readonly logger = new Logger(PusherService.name);
  private readonly pusher: Pusher | null = null;

  constructor(private readonly configService: ConfigService) {
    const appId = this.configService.get<string>('pusher.appId');
    const key = this.configService.get<string>('pusher.key');
    const secret = this.configService.get<string>('pusher.secret');
    const cluster = this.configService.get<string>('pusher.cluster');

    if (appId && key && secret && cluster) {
      this.pusher = new Pusher({
        appId,
        key,
        secret,
        cluster,
        useTLS: true,
      });
    } else {
      this.logger.warn(
        'Pusher credentials are not fully configured. Real-time events are disabled.',
      );
    }
  }

  getUserChannel(userId: number): string {
    return `private-user-${userId}`;
  }

  async trigger(channel: string, event: string, data: unknown): Promise<void> {
    if (!this.pusher) {
      return;
    }

    try {
      await this.pusher.trigger(channel, event, data);
    } catch (error) {
      // نسجل الخطأ دون إسقاط العملية الأساسية في النظام
      this.logger.error(
        `Failed to trigger Pusher event "${event}" on channel "${channel}"`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  authorizeChannel(socketId: string, channelName: string) {
    if (!this.pusher) {
      throw new Error('Pusher is not configured');
    }

    return this.pusher.authorizeChannel(socketId, channelName);
  }
}