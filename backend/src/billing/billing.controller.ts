import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { BillingService } from './billing.service.js';

@ApiTags('Billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Get('summary')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiOperation({ summary: 'Tổng quan công nợ & tỷ lệ lấp đầy' })
  getSummary(@Query('propertyId') propertyId?: string) {
    return this.billingService.getAdminSummary(propertyId);
  }

  @Get('my-invoices')
  @Roles(UserRole.TENANT)
  @ApiOperation({ summary: 'Người thuê xem hóa đơn và mã VietQR của mình' })
  getMyInvoices(@CurrentUser() user: AuthUser) {
    return this.billingService.getMyInvoices(user.userId);
  }
}
