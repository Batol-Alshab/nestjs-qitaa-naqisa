
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';

import { SubscriptionPlansService } from './subscription-plans.service.js';

import { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto.js';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto.js';
import { UpdateSubscriptionPlanStatusDto } from './dto/update-subscription-plan-status.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@Controller('subscription-plans')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SubscriptionPlansController {
  constructor(
    private readonly subscriptionPlansService: SubscriptionPlansService,
  ) {}

  // Create plan - Admin only
  @Post()
  @Roles(UserRole.ADMIN)
  create(@Body() createDto: CreateSubscriptionPlanDto) {
    return this.subscriptionPlansService.create(createDto);
  }

  // Get plans - Admin sees all, business owner sees active only
  @Get()
  @Roles(UserRole.ADMIN, UserRole.BUSINESS_OWNER)
  findAll(@Req() req: { user: { role: UserRole } }) {
    const isAdmin = req.user.role === UserRole.ADMIN;

    return this.subscriptionPlansService.findAll(isAdmin);
  }

  // Get plan by ID
  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.BUSINESS_OWNER)
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: { user: { role: UserRole } },
  ) {
    const isAdmin = req.user.role === UserRole.ADMIN;

    return this.subscriptionPlansService.findOne(id, isAdmin);
  }

  // Update plan - Admin only
  @Patch(':id')
  @Roles(UserRole.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateDto: UpdateSubscriptionPlanDto,
  ) {
    return this.subscriptionPlansService.update(id, updateDto);
  }

  // Activate / deactivate plan - Admin only
  @Patch(':id/status')
  @Roles(UserRole.ADMIN)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStatusDto: UpdateSubscriptionPlanStatusDto,
  ) {
    return this.subscriptionPlansService.updateStatus(
      id,
      updateStatusDto,
    );
  }
}
