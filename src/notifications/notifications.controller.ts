import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { NotificationsService } from './notifications.service.js';
import { NotificationsQueryDto } from './dto/notifications-query.dto.js';
import { PusherAuthDto } from './dto/pusher-auth.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { UserRole } from '../common/enums/user-role.enum.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    role: UserRole;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('my')
  findMy(
    @Req() req: AuthenticatedRequest,
    @Query() query: NotificationsQueryDto,
  ) {
    return this.notificationsService.findMyNotifications(req.user.id, query);
  }

  @Get('my/unread-count')
  getUnreadCount(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.getUnreadCount(req.user.id);
  }

  @Patch('read-all')
  markAllAsRead(@Req() req: AuthenticatedRequest) {
    return this.notificationsService.markAllAsRead(req.user.id);
  }

  @Patch(':id/read')
  markAsRead(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.notificationsService.markAsRead(id, req.user.id);
  }

  // Endpoint لمصادقة القنوات الخاصة في Pusher
  @Post('pusher/auth')
  authorizePusher(
    @Req() req: AuthenticatedRequest,
    @Body() dto: PusherAuthDto,
  ) {
    return this.notificationsService.authorizePusherChannel(
      req.user.id,
      dto.socket_id,
      dto.channel_name,
    );
  }
}