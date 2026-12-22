import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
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
import { BulkMeterReadingsDto } from './dto/bulk-meter-readings.dto.js';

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

  @Get('meters')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: true })
  @ApiQuery({ name: 'month', required: true, example: '2026-12' })
  @ApiOperation({ summary: 'Bảng chốt chỉ số điện nước theo khu trọ và tháng' })
  getMeterGrid(
    @Query('propertyId') propertyId: string,
    @Query('month') billingMonth: string,
  ) {
    return this.billingService.getMeterGrid(propertyId, billingMonth);
  }

  @Post('meters/bulk')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Lưu hàng loạt chỉ số điện nước trong tháng' })
  bulkUpsertMeters(
    @CurrentUser() user: AuthUser,
    @Body() dto: BulkMeterReadingsDto,
  ) {
    return this.billingService.bulkUpsertMeters(user.userId, dto);
  }

  @Get('my-invoices')
  @Roles(UserRole.TENANT)
  @ApiOperation({ summary: 'Người thuê xem hóa đơn và mã VietQR của mình' })
  getMyInvoices(@CurrentUser() user: AuthUser) {
    return this.billingService.getMyInvoices(user.userId);
  }
}
