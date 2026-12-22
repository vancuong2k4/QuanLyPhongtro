import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { TicketStatus, UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';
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
  @ApiQuery({ name: 'status', enum: TicketStatus, required: false })
  @ApiOperation({ summary: 'Danh sách sự cố cần xử lý (Admin)' })
  findAll(
    @Query('propertyId') propertyId?: string,
    @Query('status') status?: TicketStatus,
  ) {
    return this.ticketsService.findAll(propertyId, status);
  }

  @Get('my-tickets')
  @Roles(UserRole.TENANT)
  @ApiOperation({ summary: 'Danh sách sự cố đã gửi (Người thuê)' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.ticketsService.findForTenant(user.userId);
  }

  @Post()
  @Roles(UserRole.TENANT, UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Gửi phiếu báo sự cố mới' })
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTicketDto) {
    return this.ticketsService.createTicket(user, dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Cập nhật trạng thái, mức độ và chi phí sửa chữa' })
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.ticketsService.updateTicket(id, dto);
  }
}
