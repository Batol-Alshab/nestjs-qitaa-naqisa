
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { CustomRequest } from './requests/entities/custom-request.entity.js';
import { RequestAttachment } from './requests/entities/request-attachment.entity.js';
import { RequestMeasurement } from './requests/entities/request-measurement.entity.js';
import { RequestStatusHistory } from './requests/entities/request-status-history.entity.js';
import { Quotation } from './quotations/entities/quotation.entity.js';
import { RequestsController } from './requests/requests.controller.js';
import { RequestsService } from './requests/requests.service.js';
import { QuotationsController } from './quotations/quotations.controller.js';
import { QuotationsService } from './quotations/quotations.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      CustomRequest,
      RequestAttachment,
      RequestMeasurement,
      RequestStatusHistory,
      Quotation
    ]),
  ],

   controllers: [
    RequestsController,
    QuotationsController
  ],
  providers: [
    RequestsService,
    QuotationsService
  ],
  exports: [TypeOrmModule],
})
export class ManufacturingModule {}
