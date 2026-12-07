
import {
  IsIn,
  IsOptional,
  IsString,
  ValidateIf,
  MaxLength,
} from 'class-validator';

export class ReviewSubscriptionDto {
  @IsIn(['APPROVE', 'REJECT', 'ACTIVE'])
  decision: 'APPROVE' | 'REJECT' | 'ACTIVE';

  @ValidateIf((dto) => dto.decision === 'REJECT')
  @IsString()
  @MaxLength(1000)
  rejectionReason?: string;
}
