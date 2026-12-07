import {
  IsNumber,
  IsOptional,
  IsString,
  IsUppercase,
  Length,
  MaxLength,
  Min,
} from 'class-validator';

export class VerifyPaymentTransactionDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  verifiedAmount: number;

  @IsString()
  @Length(3, 3)
  @IsUppercase()
  currency: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
