
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  Req,
  UseGuards,
} from '@nestjs/common';

import { SubscriptionsService } from './subscriptions.service.js';

import { CreateSubscriptionDto } from './dto/create-subscription.dto.js';
import { ReviewSubscriptionDto } from './dto/review-subscription.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    role: UserRole;
  };
}

@Controller('subscriptions')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
  ) {}

  // Business owner: create subscription request
  @Post()
  @Roles(UserRole.BUSINESS_OWNER)
  create(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.subscriptionsService.create(
      req.user.id,
      dto,
    );
  }

  // Admin: get all subscriptions
  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.subscriptionsService.findAll();
  }

  // Business owner: get own business subscriptions
  @Get('my')
  @Roles(UserRole.BUSINESS_OWNER)
  findMySubscriptions(@Req() req: AuthenticatedRequest) {
    return this.subscriptionsService.findMySubscriptions(
      req.user.id,
    );
  }

  // Admin or business owner: get subscription details
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BUSINESS_OWNER)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    const isAdmin = req.user.role === UserRole.ADMIN;

    return this.subscriptionsService.findOne(
      id,
      req.user.id,
      isAdmin,
    );
  }

  // Admin: approve or reject subscription
  @Patch(':id/review')
  @Roles(UserRole.ADMIN)
  review(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: ReviewSubscriptionDto,
  ) {
    return this.subscriptionsService.review(
      id,
      req.user.id,
      dto,
    );
  }
}
