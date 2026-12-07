import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSubscriptionPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}