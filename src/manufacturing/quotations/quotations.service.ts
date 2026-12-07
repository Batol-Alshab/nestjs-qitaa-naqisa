
import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CreateQuotationDto } from './dto/create-quotation.dto.js';
import { Quotation } from './entities/quotation.entity.js';
import { CustomRequest } from '../requests/entities/custom-request.entity.js';
import { RequestStatusHistory } from '../requests/entities/request-status-history.entity.js';
import { User } from '../../users/entities/user.entity.js';

import { UserRole } from '../../common/enums/user-role.enum.js';
import { QuotationStatus } from '../../common/enums/quotation-status.enum.js';
import { CustomRequestStatus } from '../../common/enums/custom-request-status.enum.js';
import { randomBytes } from 'node:crypto';
import { OrderStatus } from '../../common/enums/order-status.enum.js';
import { OrderType } from '../../common/enums/order-type.enum.js';
import { RespondToQuotationDto } from './dto/respond-to-quotation.dto.js';
import { Order } from '../../orders/entities/order.entity.js';
import { OrderItem } from '../../orders/entities/order-item.entity.js';


@Injectable()
export class QuotationsService {
  constructor(private readonly dataSource: DataSource) { }

  async create(dto: CreateQuotationDto, adminId: number) {
    return this.dataSource.transaction(async (manager) => {
      const userRepository = manager.getRepository(User);
      const requestRepository = manager.getRepository(CustomRequest);
      const quotationRepository = manager.getRepository(Quotation);
      const historyRepository = manager.getRepository(RequestStatusHistory);

      // 1. Verify the admin account
      const admin = await userRepository.findOne({
        where: {
          id: adminId,
          isActive: true,
        },
      });

      if (!admin || admin.role !== UserRole.ADMIN) {
        throw new ForbiddenException(
          'Only active administrators can create quotations.',
        );
      }

      // 2. Find and lock the request
      const request = await requestRepository.findOne({
        where: { id: dto.requestId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!request) {
        throw new NotFoundException('Manufacturing request not found.');
      }

      // 3. Check whether the request can receive a quotation
      const allowedStatuses = [
        CustomRequestStatus.PENDING,
        CustomRequestStatus.UNDER_REVIEW,
        CustomRequestStatus.QUOTATION_SENT,
      ];

      if (!allowedStatuses.includes(request.status)) {
        throw new BadRequestException(
          'A quotation cannot be created for this request status.',
        );
      }

      // 4. Prevent multiple pending quotations
      const pendingQuotation = await quotationRepository.findOne({
        where: {
          request: { id: request.id },
          status: QuotationStatus.PENDING,
        },
      });

      if (pendingQuotation) {
        throw new BadRequestException(
          'This request already has a pending quotation.',
        );
      }

      // 5. Validate expiration date
      let validUntil: Date | null = null;

      if (dto.validUntil) {
        validUntil = new Date(dto.validUntil);

        if (
          Number.isNaN(validUntil.getTime()) ||
          validUntil.getTime() <= Date.now()
        ) {
          throw new BadRequestException(
            'Quotation expiration date must be in the future.',
          );
        }
      }

      // 6. Calculate the next quotation version
      const latestQuotation = await quotationRepository.findOne({
        where: {
          request: { id: request.id },
        },
        order: { version: 'DESC' },
      });

      const nextVersion = latestQuotation
        ? latestQuotation.version + 1
        : 1;

      // 7. Create the quotation
      const quotation = quotationRepository.create({
        version: nextVersion,
        price: dto.price,
        material: dto.material,
        estimatedDuration: dto.estimatedDuration,
        durationUnit: dto.durationUnit,
        description: dto.description ?? null,
        status: QuotationStatus.PENDING,
        validUntil,
        respondedAt: null,
        request,
        createdBy: admin,
      });

      const savedQuotation = await quotationRepository.save(quotation);

      // 8. Update the manufacturing request status
      const oldStatus = request.status;

      request.status = CustomRequestStatus.QUOTATION_SENT;
      await requestRepository.save(request);

      // 9. Record the status history
      const history = historyRepository.create({
        oldStatus,
        newStatus: CustomRequestStatus.QUOTATION_SENT,
        note: `Quotation version ${nextVersion} was created.`,
        request,
        changedBy: admin,
      });

      await historyRepository.save(history);

      return {
        message: 'Quotation created successfully.',
        quotation: savedQuotation,
      };
    });
  }


  async findAll() {
    const quotationRepository = this.dataSource.getRepository(Quotation);

    const quotations = await quotationRepository.find({
      relations: {
        request: {
          customer: true,
        },
        createdBy: true,
      },
      order: {
        createdAt: 'DESC',
      },
    });

    return {
      total: quotations.length,
      quotations,
    };
  }

  async findOne(id: number) {
    const quotationRepository = this.dataSource.getRepository(Quotation);

    const quotation = await quotationRepository.findOne({
      where: { id },
      relations: {
        request: {
          customer: true,
          attachments: true,
          measurements: true,
        },
        createdBy: true,
      },
    });

    if (!quotation) {
      throw new NotFoundException('Quotation not found.');
    }

    return quotation;
  }


  async respondToQuotation(
    quotationId: number,
    customerId: number,
    dto: RespondToQuotationDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const userRepository = manager.getRepository(User);
      const quotationRepository = manager.getRepository(Quotation);
      const requestRepository = manager.getRepository(CustomRequest);
      const historyRepository = manager.getRepository(RequestStatusHistory);
      const orderRepository = manager.getRepository(Order);
      const orderItemRepository = manager.getRepository(OrderItem);

      // 1. Verify customer
      const customer = await userRepository.findOne({
        where: {
          id: customerId,
          isActive: true,
          role: UserRole.CUSTOMER,
        },
      });

      if (!customer) {
        throw new ForbiddenException(
          'Only active customers can respond to quotations.',
        );
      }

      // 2. Find and lock quotation


      const quotation = await quotationRepository.findOne({
        where: { id: quotationId },
        relations: {
          request: {
            customer: true,
          },
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!quotation) {
        throw new NotFoundException('Quotation not found.');
      }

      // const quotation = await quotationRepository.findOne({
      //   where: { id: quotationId },
      //   lock: { mode: 'pessimistic_write' },
      // });

      // if (!quotation) {
      //   throw new NotFoundException('Quotation not found.');
      // }



      // const request = await requestRepository.findOne({
      //   where: { id: quotation.request.id },
      //   lock: { mode: 'pessimistic_write' },
      // });

      // if (!request) {
      //   throw new NotFoundException('Manufacturing request not found.');
      // }

      const request = await requestRepository.findOne({
        where: {
          quotations: {
            id: quotation.id,
          },
        },
        relations: {
          customer: true,
        },
        lock: {
          mode: 'pessimistic_write',
        },
      });

      if (!request) {
        throw new NotFoundException('Request not found.');
      }

      // 3. Verify ownership
      if (request.customer?.id !== customerId) {
        throw new NotFoundException('Quotation not found.');
      }

      // 4. Check quotation status
      if (quotation.status !== QuotationStatus.PENDING) {
        throw new BadRequestException(
          'This quotation has already been answered.',
        );
      }

      if (request.status !== CustomRequestStatus.QUOTATION_SENT) {
        throw new BadRequestException(
          'This request cannot receive a quotation response.',
        );
      }

      // 5. Check expiration before acceptance
      const now = new Date();

      if (
        dto.action === 'ACCEPT' &&
        quotation.validUntil !== null &&
        new Date(quotation.validUntil).getTime() <= now.getTime()
      ) {
        throw new BadRequestException(
          'This quotation has expired and cannot be accepted.',
        );
      }

      // 6. Update quotation response
      const oldRequestStatus = request.status;

      quotation.respondedAt = now;

      if (dto.action === 'REJECT') {
        quotation.status = QuotationStatus.REJECTED;
        request.status = CustomRequestStatus.CANCELLED;
      } else {
        quotation.status = QuotationStatus.ACCEPTED;
        request.status = CustomRequestStatus.CONFIRMED;
      }

      const savedQuotation = await quotationRepository.save(quotation);
      const savedRequest = await requestRepository.save(request);

      // 7. Record request status history
      const historyNote =
        dto.action === 'ACCEPT'
          ? `Quotation version ${quotation.version} was accepted by the customer.`
          : `Quotation version ${quotation.version} was rejected by the customer.`;

      const history = historyRepository.create({
        oldStatus: oldRequestStatus,
        newStatus: savedRequest.status,
        note: historyNote,
        request: savedRequest,
        changedBy: customer,
      });

      await historyRepository.save(history);

      // 8. Create custom order only when quotation is accepted
      if (dto.action === 'ACCEPT') {
        // Prevent duplicate orders for the same quotation
        const existingOrder = await orderRepository.findOne({
          where: {
            quotation: { id: quotation.id },
          },
        });

        if (existingOrder) {
          throw new BadRequestException(
            'An order already exists for this quotation.',
          );
        }

        const priceCents = Math.round(
          Number(quotation.price) * 100,
        );

        if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
          throw new BadRequestException(
            'Invalid quotation price.',
          );
        }

        const price = Number((priceCents / 100).toFixed(2));

        const orderNumber =
          `ORD-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;

        const order = orderRepository.create({
          orderNumber,
          orderType: OrderType.CUSTOM,
          status: OrderStatus.PENDING,
          subtotal: price,
          discountAmount: 0,
          totalAmount: price,
          currency: 'SYP',
          deliveryAddress: null,
          notes: `Created from quotation #${quotation.id}`,
          customer,
          business: null,
          quotation: savedQuotation,
        });

        const savedOrder = await orderRepository.save(order);

        const orderItem = orderItemRepository.create({
          itemName: request.title,
          unitPrice: price,
          quantity: 1,
          discountPercentage: 0,
          discountAmount: 0,
          totalPrice: price,
          order: savedOrder,
          product: null,
          customRequest: savedRequest,
        });

        const savedOrderItem =
          await orderItemRepository.save(orderItem);

        return {
          message: 'Quotation accepted and order created successfully.',
          quotation: savedQuotation,
          request: savedRequest,
          order: {
            ...savedOrder,
            items: [savedOrderItem],
          },
        };
      }

      return {
        message: 'Quotation rejected successfully.',
        quotation: savedQuotation,
        request: savedRequest,
        order: null,
      };
    });
  }

  async findMy(customerId: number) {
  const quotationRepository =
    this.dataSource.getRepository(Quotation);

  const quotations = await quotationRepository.find({
    where: {
      request: {
        customer: {
          id: customerId,
        },
      },
    },
    relations: {
      request: true,
    },
    order: {
      createdAt: 'DESC',
    },
  });

  return {
    total: quotations.length,
    quotations,
  };
}


}


