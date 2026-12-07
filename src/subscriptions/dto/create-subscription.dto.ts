import { IsInt, IsNotEmpty, Min } from 'class-validator';

export class CreateSubscriptionDto {
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  planId: number;
}
