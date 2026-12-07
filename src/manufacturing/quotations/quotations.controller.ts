
import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Patch,
  UseGuards,
  Req,
} from '@nestjs/common';

import { RespondToQuotationDto } from './dto/respond-to-quotation.dto.js';

import { QuotationsService } from './quotations.service.js';
import { CreateQuotationDto } from './dto/create-quotation.dto.js';

import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { UserRole } from '../../common/enums/user-role.enum.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    role: UserRole;
  };
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('quotations')
export class QuotationsController {
  constructor(
    private readonly quotationsService: QuotationsService,
  ) { }

  @Post()
  @Roles(UserRole.ADMIN)
  create(
    @Body() createQuotationDto: CreateQuotationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.quotationsService.create(
      createQuotationDto,
      req.user.id,
    );
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll() {
    return this.quotationsService.findAll();
  }

  @Get('my')
  @Roles(UserRole.CUSTOMER)
  findMy(@Req() req: AuthenticatedRequest) {
    console.log('Authenticated user:', req.user);
    return this.quotationsService.findMy(req.user.id);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.quotationsService.findOne(id);
  }

  @Patch(':id/respond')
  @Roles(UserRole.CUSTOMER)
  respond(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondToQuotationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.quotationsService.respondToQuotation(
      id,
      req.user.id,
      dto,
    );
  }


}
