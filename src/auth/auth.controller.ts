
import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { RegisterBusinessOwnerDto } from './dto/register-business-owner.dto.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  // POST /auth/login
  @Post('login')
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }


  @Post('register')
register(@Body() registerDto: RegisterDto) {
  return this.authService.register(registerDto);
}

@Post('register-business-owner')
registerBusinessOwner(
  @Body() dto: RegisterBusinessOwnerDto,
) {
  return this.authService.registerBusinessOwner(dto);
}
}
