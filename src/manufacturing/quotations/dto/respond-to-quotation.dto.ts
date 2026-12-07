import { IsIn } from 'class-validator';

export class RespondToQuotationDto {
  @IsIn(['ACCEPT', 'REJECT'])
  action: 'ACCEPT' | 'REJECT';
}