
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

import { User } from './entities/user.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserRole } from '../common/enums/user-role.enum.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  // Remove password hash before returning user data
  private toSafeUser(user: User) {
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  // Get all users
  async findAll() {
    const users = await this.usersRepository.find({
      order: { createdAt: 'DESC' },
    });

    return users.map((user) => this.toSafeUser(user));
  }

  // Get user by ID
  async findOne(id: number) {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toSafeUser(user);
  }

  // Create a new user
  async create(dto: CreateUserDto) {
    const existingPhone = await this.usersRepository.findOne({
      where: { phone: dto.phone },
    });

    if (existingPhone) {
      throw new ConflictException('Phone number already exists');
    }

    if (dto.email) {
      const existingEmail = await this.usersRepository.findOne({
        where: { email: dto.email },
      });

      if (existingEmail) {
        throw new ConflictException('Email already exists');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = this.usersRepository.create({
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email ?? null,
      passwordHash,
      role: dto.role ?? UserRole.CUSTOMER,
    });

    const savedUser = await this.usersRepository.save(user);

    return this.toSafeUser(savedUser);
  }

  // Update user information
  async update(id: number, dto: UpdateUserDto) {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.phone && dto.phone !== user.phone) {
      const existingPhone = await this.usersRepository.findOne({
        where: { phone: dto.phone },
      });

      if (existingPhone) {
        throw new ConflictException('Phone number already exists');
      }
    }

    if (dto.email && dto.email !== user.email) {
      const existingEmail = await this.usersRepository.findOne({
        where: { email: dto.email },
      });

      if (existingEmail) {
        throw new ConflictException('Email already exists');
      }
    }

    Object.assign(user, dto);

    const updatedUser = await this.usersRepository.save(user);

    return this.toSafeUser(updatedUser);
  }

  // Activate or deactivate user
  async setActiveStatus(id: number, isActive: boolean) {
    const user = await this.usersRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.isActive = isActive;

    const updatedUser = await this.usersRepository.save(user);

    return this.toSafeUser(updatedUser);
  }

  // Change current user's password
async changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
) {
  const user = await this.usersRepository
    .createQueryBuilder('user')
    .addSelect('user.passwordHash')
    .where('user.id = :userId', { userId })
    .getOne();

  if (!user) {
    throw new NotFoundException('User not found');
  }

  const isPasswordValid = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw new UnauthorizedException('Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);

  await this.usersRepository.save(user);

  return {
    message: 'Password changed successfully',
  };
}
}
