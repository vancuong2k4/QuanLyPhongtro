import {
  Body,
  Controller,
  Delete,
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
import { UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';
import { ExpensesService } from './expenses.service.js';

@ApiTags('Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'month', required: false, example: '2026-12' })
  @ApiQuery({ name: 'category', required: false })
  @ApiOperation({ summary: 'Danh sách chi phí vận hành khu trọ' })
  findAll(
    @Query('propertyId') propertyId?: string,
    @Query('month') month?: string,
    @Query('category') category?: string,
  ) {
    return this.expensesService.findAll(propertyId, month, category);
  }

  @Get('profit-report')
  @Roles(UserRole.ADMIN)
  @ApiQuery({ name: 'month', required: true, example: '2026-12' })
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiOperation({ summary: 'Báo cáo doanh thu thực thu, chi phí và lãi ròng tháng' })
  getProfitReport(
    @Query('month') month: string,
    @Query('propertyId') propertyId?: string,
  ) {
    return this.expensesService.getProfitReport(month, propertyId);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Ghi nhận khoản chi vận hành mới' })
  create(@Body() dto: CreateExpenseDto) {
    return this.expensesService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Cập nhật khoản chi' })
  update(@Param('id') id: string, @Body() dto: UpdateExpenseDto) {
    return this.expensesService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xóa khoản chi' })
  remove(@Param('id') id: string) {
    return this.expensesService.remove(id);
  }
}
