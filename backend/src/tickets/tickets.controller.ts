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
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { TicketsService } from './tickets.service.js';

@ApiTags('Tickets')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiOperation({ summary: 'Danh sách sự cố cần xử lý (Admin)' })
  findAll(@Query('propertyId') propertyId?: string) {
    return this.ticketsService.findAll(propertyId);
  }

  @Get('my-tickets')
  @Roles(UserRole.TENANT)
  @ApiOperation({ summary: 'Danh sách sự cố đã gửi (Người thuê)' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.ticketsService.findForTenant(user.userId);
  }

  @Post()
  @Roles(UserRole.TENANT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Gửi phiếu báo sự cố mới' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    return this.ticketsService.createForTenant(user.userId, dto);
  }
}
