
import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { SubscriptionPlan } from './entities/subscription-plan.entity.js';

import { CreateSubscriptionPlanDto } from './dto/create-subscription-plan.dto.js';
import { UpdateSubscriptionPlanDto } from './dto/update-subscription-plan.dto.js';
import { UpdateSubscriptionPlanStatusDto } from './dto/update-subscription-plan-status.dto.js';

@Injectable()
export class SubscriptionPlansService {
  constructor(
    @InjectRepository(SubscriptionPlan)
    private readonly plansRepository: Repository<SubscriptionPlan>,
  ) {}

  // Create a new subscription plan
  async create(createSubscriptionPlanDto: CreateSubscriptionPlanDto,): Promise<SubscriptionPlan> {
    const existingPlan = await this.plansRepository.findOne({
      where: { name: createSubscriptionPlanDto.name },
    });

    if (existingPlan) {
      throw new ConflictException(
        'A subscription plan with this name already exists',
      );
    }

    const plan = this.plansRepository.create(createSubscriptionPlanDto);

    return this.plansRepository.save(plan);
  }

  // Get all active plans for business owners
  // Admin can see all plans, including inactive ones
  async findAll(isAdmin: boolean): Promise<SubscriptionPlan[]> {
    return this.plansRepository.find({
      where: isAdmin ? {} : { isActive: true },
      order: { createdAt: 'DESC' },
    });
  }

  // Get one plan
  async findOne(id: number, isAdmin: boolean): Promise<SubscriptionPlan> {
    const plan = await this.plansRepository.findOne({
      where: isAdmin
        ? { id }
        : { id, isActive: true },
    });

    if (!plan) {
      throw new NotFoundException('Subscription plan not found');
    }

    return plan;
  }

  // Update plan details
  async update(
    id: number,
    updateSubscriptionPlanDto: UpdateSubscriptionPlanDto,
  ): Promise<SubscriptionPlan> {
    const plan = await this.plansRepository.findOne({
      where: { id },
    });

    if (!plan) {
      throw new NotFoundException('Subscription plan not found');
    }

    if (
      updateSubscriptionPlanDto.name &&
      updateSubscriptionPlanDto.name !== plan.name
    ) {
      const existingPlan = await this.plansRepository.findOne({
        where: { name: updateSubscriptionPlanDto.name },
      });

      if (existingPlan) {
        throw new ConflictException(
          'A subscription plan with this name already exists',
        );
      }
    }

    Object.assign(plan, updateSubscriptionPlanDto);

    return this.plansRepository.save(plan);
  }

  // Activate or deactivate a plan
  async updateStatus(
    id: number,
    updateStatusDto: UpdateSubscriptionPlanStatusDto,
  ): Promise<SubscriptionPlan> {
    const plan = await this.plansRepository.findOne({
      where: { id },
    });

    if (!plan) {
      throw new NotFoundException('Subscription plan not found');
    }

    plan.isActive = updateStatusDto.isActive;

    return this.plansRepository.save(plan);
  }
}
