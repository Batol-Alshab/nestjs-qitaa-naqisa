import { IsString, Length } from 'class-validator';

export class RejectBusinessDto {
  @IsString()
  @Length(3, 500)
  reason: string;
}