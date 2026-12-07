import { IsEnum, IsIn, IsOptional } from 'class-validator';
import { PaymentStatus } from '../../common/enums/payment-status.enum.js';

export class PaymentsQueryDto {
  @IsOptional()
  @IsIn(['SUBSCRIPTION', 'ORDER'])
  targetType?: 'SUBSCRIPTION' | 'ORDER';

  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;
}