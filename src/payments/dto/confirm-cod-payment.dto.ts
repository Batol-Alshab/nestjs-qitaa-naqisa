import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmCodPaymentDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}