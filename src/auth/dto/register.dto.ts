import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @Length(3, 150)
  fullName: string;

  @IsString()
  @Length(8, 20)
  phone: string;

  @IsOptional()
  @IsEmail()
  @Length(1, 254)
  email?: string;

  @IsString()
  @MinLength(8)
  password: string;
}