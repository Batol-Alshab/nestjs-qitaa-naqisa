import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { RequestsService } from './requests.service.js';
import { RequestsController } from './requests.controller.js';

import { CustomRequest } from './entities/custom-request.entity.js';
import { RequestAttachment } from './entities/request-attachment.entity.js';
import { RequestStatusHistory } from './entities/request-status-history.entity.js';
import { User } from '../../users/entities/user.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CustomRequest,
      RequestAttachment,
      RequestStatusHistory,
      User,
    ]),
  ],
  controllers: [RequestsController],
  providers: [RequestsService],
  exports: [RequestsService],
})
export class RequestsModule {}