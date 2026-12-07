import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { randomBytes } from 'node:crypto';

import { Order } from './entities/order.entity.js';
import { OrderItem } from './entities/order-item.entity.js';
import { Business } from '../businesses/entities/business.entity.js';
import { Subscription } from '../subscriptions/entities/subscription.entity.js';
import { User } from '../users/entities/user.entity.js';

import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';

import { UserRole } from '../common/enums/user-role.enum.js';
import { BusinessStatus } from '../common/enums/business-status.enum.js';
import { SubscriptionStatus } from '../common/enums/subscription-status.enum.js';
import { OrderType } from '../common/enums/order-type.enum.js';
import { OrderStatus } from '../common/enums/order-status.enum.js';
import { Product } from '../catalog/products/entities/product.entity.js';

interface AuthenticatedUser {
  id: number;
  phone: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

// يحول المبلغ إلى أصغر وحدة نقدية لتجنب أخطاء الكسور العشرية.
function toCents(value: number | string): number {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount < 0) {
    throw new BadRequestException('Invalid monetary value');
  }

  return Math.round(amount * 100);
}

function fromCents(value: number): number {
  return Number((value / 100).toFixed(2));
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(Order)
    private readonly ordersRepository: Repository<Order>,

    @InjectRepository(OrderItem)
    private readonly orderItemsRepository: Repository<OrderItem>,

    @InjectRepository(Product)
    private readonly productsRepository: Repository<Product>,

    @InjectRepository(Business)
    private readonly businessesRepository: Repository<Business>,

    @InjectRepository(Subscription)
    private readonly subscriptionsRepository: Repository<Subscription>,
  ) {}

  async create(
    authenticatedUser: AuthenticatedUser,
    createOrderDto: CreateOrderDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      // 1. جلب المستخدم من قاعدة البيانات والتحقق من حسابه
      const user = await manager.getRepository(User).findOne({
        where: {
          id: authenticatedUser.id,
          isActive: true,
        },
      });

      if (!user) {
        throw new NotFoundException('User not found or inactive');
      }

      if (
        user.role !== UserRole.CUSTOMER &&
        user.role !== UserRole.BUSINESS_OWNER
      ) {
        throw new ForbiddenException('You cannot create customer orders');
      }

      // 2. منع تكرار المنتج ضمن الطلب نفسه
      const productIds = createOrderDto.items.map((item) => item.productId);

      if (new Set(productIds).size !== productIds.length) {
        throw new BadRequestException('Duplicate products are not allowed');
      }

      // 3. جلب المنتجات من قاعدة البيانات
      const products = await manager.getRepository(Product).find({
        where: productIds.map((id) => ({
          id,
          isActive: true,
          isAvailable: true,
        })),
      });

      if (products.length !== productIds.length) {
        throw new BadRequestException('One or more products are unavailable');
      }

      const productsMap = new Map(
        products.map((product) => [product.id, product]),
      );

      // 4. التحقق من النشاط التجاري والاشتراك
      let business: Business | null = null;
      let discountPercentage = 0;

      if (user.role === UserRole.BUSINESS_OWNER) {
        business = await manager.getRepository(Business).findOne({
          where: {
            owner: { id: user.id },
            status: BusinessStatus.APPROVED,
          },
        });

        if (!business) {
          throw new ForbiddenException(
            'Your business must be approved before placing orders',
          );
        }

        const now = new Date();

        const activeSubscriptions = await manager
          .getRepository(Subscription)
          .find({
            where: {
              business: { id: business.id },
              status: SubscriptionStatus.ACTIVE,
            },
          });

        const eligibleSubscriptions = activeSubscriptions.filter(
          (subscription) =>
            subscription.startsAt !== null &&
            subscription.endsAt !== null &&
            subscription.startsAt <= now &&
            subscription.endsAt >= now,
        );

        if (eligibleSubscriptions.length > 1) {
          throw new BadRequestException(
            'Multiple active subscriptions found for this business',
          );
        }

        if (eligibleSubscriptions.length === 1) {
          discountPercentage = Number(
            eligibleSubscriptions[0].discountPercentage,
          );

          if (
            !Number.isFinite(discountPercentage) ||
            discountPercentage < 0 ||
            discountPercentage > 100
          ) {
            throw new BadRequestException(
              'Invalid subscription discount percentage',
            );
          }
        }
      }

      // 5. حساب الأسعار والخصومات من بيانات قاعدة البيانات
      let subtotalCents = 0;
      let discountCents = 0;

      const orderItemsData = createOrderDto.items.map((item) => {
        const product = productsMap.get(item.productId);

        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        const unitPriceCents = toCents(product.basePrice);
        const lineSubtotalCents = unitPriceCents * item.quantity;

        const lineDiscountCents = Math.round(
          (lineSubtotalCents * discountPercentage) / 100,
        );

        const lineTotalCents = lineSubtotalCents - lineDiscountCents;

        subtotalCents += lineSubtotalCents;
        discountCents += lineDiscountCents;

        return {
          itemName: product.name,
          unitPrice: fromCents(unitPriceCents),
          quantity: item.quantity,
          discountPercentage,
          discountAmount: fromCents(lineDiscountCents),
          totalPrice: fromCents(lineTotalCents),
          product,
        };
      });

      const totalCents = subtotalCents - discountCents;

      // 6. إنشاء الطلب وعناصره
      const orderNumber = `ORD-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;

      const orderRepository = manager.getRepository(Order);
      const orderItemsRepository = manager.getRepository(OrderItem);

      const order = orderRepository.create({
        orderNumber,
        orderType: OrderType.READY_PRODUCTS,
        status: OrderStatus.PENDING,
        subtotal: fromCents(subtotalCents),
        discountAmount: fromCents(discountCents),
        totalAmount: fromCents(totalCents),
        currency: 'SYP',
        deliveryAddress: createOrderDto.deliveryAddress ?? null,
        notes: createOrderDto.notes ?? null,
        customer: user,
        business,
      });

      const savedOrder = await orderRepository.save(order);

      const orderItems = orderItemsData.map((item) =>
        orderItemsRepository.create({
          ...item,
          order: savedOrder,
          customRequest: null,
        }),
      );

      await orderItemsRepository.save(orderItems);

      return {
        message: 'Order created successfully',
        order: {
          id: savedOrder.id,
          orderNumber: savedOrder.orderNumber,
          orderType: savedOrder.orderType,
          status: savedOrder.status,
          subtotal: savedOrder.subtotal,
          discountAmount: savedOrder.discountAmount,
          totalAmount: savedOrder.totalAmount,
          currency: savedOrder.currency,
          items: orderItems,
        },
      };
    });
  }

  async findAll(userId: number, role: UserRole) {
    if (role === UserRole.ADMIN) {
      const orders = await this.ordersRepository.find({
        relations: {
          customer: true,
          business: true,
          quotation: true,
          items: {
            product: true,
            customRequest: true,
          },
          payment: true,
        },
        order: {
          createdAt: 'DESC',
        },
      });

      return orders;
    } else if (role === UserRole.BUSINESS_OWNER) {
      const orders = await this.ordersRepository.find({
        relations: {
          customer: true,
          business: true,
          quotation: true,
          items: {
            product: true,
            customRequest: true,
          },
          payment: true,
        },
        order: {
          createdAt: 'DESC',
        },
        where: {
          business: {
            owner: {
              id: userId,
            },
          },
        },
      });

      return orders;
    } else if (role === UserRole.CUSTOMER) {
      const orders = await this.ordersRepository.find({
        relations: {
          customer: true,
          business: true,
          quotation: true,
          items: {
            product: true,
            customRequest: true,
          },
          payment: true,
        },
        order: {
          createdAt: 'DESC',
        },
        where: {
          customer: {
            id: userId,
          },
        },
      });

      return orders;
    }
  }

  async findOne(id: number, authenticatedUser: AuthenticatedUser) {
    const order = await this.ordersRepository.findOne({
      where: { id },
      relations: {
        customer: true,
        business: true,
        quotation: true,
        items: {
          product: true,
          customRequest: true,
        },
        payment: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Admin can access any order
    if (authenticatedUser.role === UserRole.ADMIN) {
      return order;
    }

    // Customers and business owners can access their own orders only
    if (order.customer.id !== authenticatedUser.id) {
      throw new NotFoundException('Order not found');
    }

    return order;
  }

  async update(id: number, updateOrderDto: UpdateOrderDto) {
    const order = await this.ordersRepository.findOne({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    order.status = updateOrderDto.status;

    const updatedOrder = await this.ordersRepository.save(order);

    return {
      message: 'Order updated successfully',
      order: updatedOrder,
    };
  }

  async remove(id: number) {
    const order = await this.ordersRepository.findOne({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    await this.ordersRepository.remove(order);

    return {
      message: 'Order deleted successfully',
    };
  }
}
