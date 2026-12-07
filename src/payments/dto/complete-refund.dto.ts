import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CompleteRefundDto {
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}