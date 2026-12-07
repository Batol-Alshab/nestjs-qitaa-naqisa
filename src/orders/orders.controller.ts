
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Req,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import { OrdersService } from './orders.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';

interface AuthenticatedUser {
  id: number;
  phone: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

interface AuthenticatedRequest {
  user: AuthenticatedUser;
}

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(
    @Req() req: AuthenticatedRequest,
    @Body() createOrderDto: CreateOrderDto,
  ) {
    return this.ordersService.create(req.user, createOrderDto);
  }

@Get()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.ADMIN,UserRole.CUSTOMER, UserRole.BUSINESS_OWNER)
findAll(@Req() req: AuthenticatedRequest) {
  return this.ordersService.findAll( req.user.id, req.user.role);
}



@Get(':id')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(
  UserRole.CUSTOMER,
  UserRole.BUSINESS_OWNER,
  UserRole.ADMIN,
)
findOne(
  @Param('id', ParseIntPipe) id: number,
  @Req() req: AuthenticatedRequest,
) {
  return this.ordersService.findOne(id, req.user);
}

@Patch(':id')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.ADMIN)
update(
  @Param('id', ParseIntPipe) id: number,
  @Body() updateOrderDto: UpdateOrderDto,
) {
  return this.ordersService.update(id, updateOrderDto);
}

@Delete(':id')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(UserRole.ADMIN)
remove(@Param('id', ParseIntPipe) id: number) {
  return this.ordersService.remove(id);
}
}
