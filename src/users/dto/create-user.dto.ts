import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';

import { UserRole } from '../../common/enums/user-role.enum.js';

export class CreateUserDto {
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

  @IsOptional()
  @IsEnum(UserRole)
  role?: UserRole;
}