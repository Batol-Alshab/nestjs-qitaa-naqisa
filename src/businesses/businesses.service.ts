
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Business } from './entities/business.entity.js';
import { BusinessStatus } from '../common/enums/business-status.enum.js';

@Injectable()
export class BusinessesService {
  constructor(
    @InjectRepository(Business)
    private readonly businessesRepository: Repository<Business>,
  ) {}

  async findAll() {
    return this.businessesRepository.find({
      relations: {
        owner: true,
      },
      select: {
        owner: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async findOne(id: number) {
    const business = await this.businessesRepository.findOne({
      where: { id },
      relations: {
        owner: true,
      },
      select: {
        owner: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          role: true,
          isActive: true,
        },
      },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    return business;
  }

  async approve(id: number) {
    const business = await this.businessesRepository.findOne({
      where: { id },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    if (business.status !== BusinessStatus.PENDING) {
      throw new ConflictException(
        'Only pending businesses can be approved',
      );
    }

    business.status = BusinessStatus.APPROVED;
    business.rejectionReason = null;

    return this.businessesRepository.save(business);
  }

  async reject(id: number, reason: string) {
    const business = await this.businessesRepository.findOne({
      where: { id },
    });

    if (!business) {
      throw new NotFoundException('Business not found');
    }

    if (business.status !== BusinessStatus.PENDING) {
      throw new ConflictException(
        'Only pending businesses can be rejected',
      );
    }

    business.status = BusinessStatus.REJECTED;
    business.rejectionReason = reason;

    return this.businessesRepository.save(business);
  }
}
