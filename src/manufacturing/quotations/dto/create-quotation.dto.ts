
import {
  IsInt,
  IsNumber,
  IsString,
  IsOptional,
  IsIn,
  IsDateString,
  Min,
  MaxLength,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateQuotationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  requestId: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  price: number;

  @IsString()
  @MaxLength(100)
  material: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  estimatedDuration: number;

  @IsIn(['HOURS', 'DAYS'])
  durationUnit: 'HOURS' | 'DAYS';

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsDateString()
  validUntil?: string;
}
