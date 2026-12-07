import { IsString, Length, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @Length(8, 20)
  phone: string;

  @IsString()
  @MinLength(8)
  password: string;
}