
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req
} from '@nestjs/common';

import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import * as authenticatedRequestInterface from '../common/interfaces/authenticated-request.interface.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  // GET /users
  @Get()
  @Roles(UserRole.ADMIN)

  findAll() {
    return this.usersService.findAll();
  }

  // GET /users/me
@Get('me')
getMe(@Req() req: authenticatedRequestInterface.AuthenticatedRequest) {
  return this.usersService.findOne(req.user!.id);
}

  // GET /users/:id
  @Get(':id')
  @Roles(UserRole.ADMIN)

  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  // POST /users
  @Post()
  @Roles(UserRole.ADMIN)

  create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  // PATCH /users/me
@Patch('me')
updateMe(
  @Req() req: authenticatedRequestInterface.AuthenticatedRequest,
  @Body() updateUserDto: UpdateUserDto,
) {
  return this.usersService.update(req.user!.id, updateUserDto);
}


  // PATCH /users/:id
  @Patch(':id')
  @Roles(UserRole.ADMIN)

  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.update(id, updateUserDto);
  }

  // PATCH /users/:id/status
@Patch(':id/status')
@Roles(UserRole.ADMIN)

setActiveStatus(
  @Param('id', ParseIntPipe) id: number,
  @Body() dto: UpdateUserStatusDto,
) {
  return this.usersService.setActiveStatus(id, dto.isActive);
}

// PATCH /users/me/password
@Patch('me/password')
changePassword(
  @Req() req: authenticatedRequestInterface.AuthenticatedRequest,
  @Body() dto: ChangePasswordDto,
) {
  return this.usersService.changePassword(
    req.user!.id,
    dto.currentPassword,
    dto.newPassword,
  );
}


}
