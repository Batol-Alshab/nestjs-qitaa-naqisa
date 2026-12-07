
import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { User } from '../users/entities/user.entity.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { ConflictException } from '@nestjs/common';
import { UserRole } from '../common/enums/user-role.enum.js';
import { DataSource } from 'typeorm';

import { Business } from '../businesses/entities/business.entity.js';
import { BusinessStatus } from '../common/enums/business-status.enum.js';

import { RegisterBusinessOwnerDto } from './dto/register-business-owner.dto.js';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,

    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  async register(dto: RegisterDto) {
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
    role: UserRole.CUSTOMER,
    isActive: true,
  });

  const savedUser = await this.usersRepository.save(user);

  const payload = {
    sub: savedUser.id,
    phone: savedUser.phone,
    role: savedUser.role,
  };

  const accessToken = await this.jwtService.signAsync(payload);

  const { passwordHash: _, ...safeUser } = savedUser;

  return {
    message: 'Account created successfully',
    accessToken,
    user: safeUser,
  };
}

  async login(dto: LoginDto) {
    // Find user and explicitly select passwordHash
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.phone = :phone', { phone: dto.phone })
      .getOne();

    if (!user) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    // Check account status
    if (!user.isActive) {
      throw new UnauthorizedException('Your account is disabled');
    }

    // Generate JWT
    const payload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    // Return token and safe user data
    const { passwordHash, ...safeUser } = user;

    return {
      accessToken,
      user: safeUser,
    };
  }

  async registerBusinessOwner(dto: RegisterBusinessOwnerDto) {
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

  const result = await this.dataSource.transaction(async (manager) => {
    const usersRepository = manager.getRepository(User);
    const businessesRepository = manager.getRepository(Business);

    const user = usersRepository.create({
      fullName: dto.fullName,
      phone: dto.phone,
      email: dto.email ?? null,
      passwordHash,
      role: UserRole.BUSINESS_OWNER,
      isActive: true,
    });

    const savedUser = await usersRepository.save(user);

    const business = businessesRepository.create({
      businessName: dto.businessName,
      address: dto.address,
      description: dto.description ?? null,
      status: BusinessStatus.PENDING,
      rejectionReason: null,
      owner: savedUser,
    });

    const savedBusiness = await businessesRepository.save(business);

    return {
      user: savedUser,
      business: savedBusiness,
    };
  });

  const accessToken = await this.jwtService.signAsync({
    sub: result.user.id,
    phone: result.user.phone,
    role: result.user.role,
  });

  const { passwordHash: _, ...safeUser } = result.user;

  return {
    message: 'Business registration submitted successfully',
    accessToken,
    user: safeUser,
    business: result.business,
  };
}
}
