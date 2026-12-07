import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { PaymentsService } from './payments.service.js';
import { CreateOrderPaymentDto } from './dto/create-order-payment.dto.js';
import { SubmitShamCashTransactionDto } from './dto/submit-sham-cash-transaction.dto.js';
import { VerifyPaymentTransactionDto } from './dto/verify-payment-transaction.dto.js';
import { CompleteRefundDto } from './dto/complete-refund.dto.js';
import { ConfirmCodPaymentDto } from './dto/confirm-cod-payment.dto.js';
import { PaymentsQueryDto } from './dto/payments-query.dto.js';

import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../common/enums/user-role.enum.js';
import { CreateSubscriptionPaymentDto } from './dto/create-subscription-payment.dto.js';

interface AuthenticatedRequest {
  user: {
    id: number;
    role: UserRole;
  };
}

@Controller('payments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  // المسار 1: إنشاء دفع للاشتراك الموافق عليه (عند الحاجة لإنشائه يدوياً أو عبر API)
  @Post('subscriptions/:subscriptionId')
  @Roles(UserRole.ADMIN,UserRole.BUSINESS_OWNER)
  createSubscriptionPayment(
    @Param('subscriptionId', ParseIntPipe) subscriptionId: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateSubscriptionPaymentDto,
  ) {
    return this.paymentsService.createSubscriptionPayment(
      subscriptionId,
      { userId: req.user.id, role: req.user.role },
      dto,
    );
  }
  // المسار 1: صاحب الورشة يرسل رقم تحويل Sham Cash للاشتراك
  @Post('subscriptions/:subscriptionId/sham-cash')
  @Roles(UserRole.BUSINESS_OWNER)
  submitSubscriptionShamCash(
    @Param('subscriptionId', ParseIntPipe) subscriptionId: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: SubmitShamCashTransactionDto,
  ) {
    return this.paymentsService.submitSubscriptionShamCash(
      subscriptionId,
      req.user.id,
      dto,
    );
  }

  // المسار 2: إنشاء دفع مرتبط بالطلبية
  @Post('orders/:orderId')
  @Roles(UserRole.CUSTOMER, UserRole.BUSINESS_OWNER)
  createOrderPayment(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateOrderPaymentDto,
  ) {
    return this.paymentsService.createOrderPayment(
      orderId,
      req.user.id,
      dto,
    );
  }

  // المسار 2: صاحب الطلب يرسل رقم تحويل Sham Cash
  @Post('orders/:orderId/sham-cash')
  @Roles(UserRole.CUSTOMER, UserRole.BUSINESS_OWNER)
  submitOrderShamCash(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: SubmitShamCashTransactionDto,
  ) {
    return this.paymentsService.submitOrderShamCash(
      orderId,
      req.user.id,
      dto,
    );
  }

  // تأكيد استلام الدفع عند التسليم
  @Patch('orders/:orderId/confirm-cod')
  @Roles(UserRole.ADMIN)
  confirmCashOnDelivery(
    @Param('orderId', ParseIntPipe) orderId: number,
    @Body() dto: ConfirmCodPaymentDto,
  ) {
    return this.paymentsService.confirmCashOnDelivery(orderId, dto);
  }

  //  الأدمن: التحقق من التحويل وإدخال المبلغ المتحقق منه
  @Patch('transactions/:transactionId/verify')
  @Roles(UserRole.ADMIN)
  verifyTransaction(
    @Param('transactionId', ParseIntPipe) transactionId: number,
    @Req() req: AuthenticatedRequest,
    @Body() dto: VerifyPaymentTransactionDto,
  ) {
    return this.paymentsService.verifyTransaction(
      transactionId,
      req.user.id,
      dto,
    );
  }
// الأدمن: توثيق إتمام الاسترداد اليدوي
  @Patch('transactions/:transactionId/refund')
  @Roles(UserRole.ADMIN)
  completeRefund(
    @Param('transactionId', ParseIntPipe) transactionId: number,
    @Body() dto: CompleteRefundDto,
  ) {
    return this.paymentsService.completeRefund(transactionId, dto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  findAll(@Query() query: PaymentsQueryDto) {
    return this.paymentsService.findAll(query);
  }

  @Get('my')
  @Roles(UserRole.CUSTOMER, UserRole.BUSINESS_OWNER)
  findMyPayments(@Req() req: AuthenticatedRequest) {
    return this.paymentsService.findMyPayments(req.user.id);
  }

  @Get('transactions/pending')
  @Roles(UserRole.ADMIN)
  findPendingTransactions() {
    return this.paymentsService.findPendingTransactions();
  }

  @Get('transactions/refunds-pending')
  @Roles(UserRole.ADMIN)
  findPendingRefunds() {
    return this.paymentsService.findPendingRefunds();
  }

  @Get(':id')
  @Roles(
    UserRole.ADMIN,
    UserRole.CUSTOMER,
    UserRole.BUSINESS_OWNER,
  )
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.paymentsService.findOne(id, req.user.id, req.user.role);
  }
}