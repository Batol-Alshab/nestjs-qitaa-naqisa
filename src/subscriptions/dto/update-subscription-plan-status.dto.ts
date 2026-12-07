
import { IsBoolean } from 'class-validator';

export class UpdateSubscriptionPlanStatusDto {
  @IsBoolean()
  isActive: boolean;
}
