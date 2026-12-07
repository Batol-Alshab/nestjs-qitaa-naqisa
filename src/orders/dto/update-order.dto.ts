import { IsEnum } from 'class-validator';
import { OrderStatus } from '../../common/enums/order-status.enum.js';

export class UpdateOrderDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}