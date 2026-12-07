
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { QuotationsService } from './quotations.service.js';
import { QuotationsController } from './quotations.controller.js';

import { Quotation } from './entities/quotation.entity.js';
import { CustomRequest } from '../requests/entities/custom-request.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { RequestStatusHistory } from '../requests/entities/request-status-history.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Quotation,
      CustomRequest,
      User,
      RequestStatusHistory
    ]),
  ],
  controllers: [QuotationsController],
  providers: [QuotationsService],
  exports: [QuotationsService],
})
export class QuotationsModule {}
