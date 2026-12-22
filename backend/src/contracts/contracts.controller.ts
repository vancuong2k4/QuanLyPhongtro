import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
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
import { ContractStatus, UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUser,
} from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { AddContractTenantDto } from './dto/add-contract-tenant.dto.js';
import { CreateContractDto } from './dto/create-contract.dto.js';
import { TerminateContractDto } from './dto/terminate-contract.dto.js';
import { ContractsService } from './contracts.service.js';

@ApiTags('Contracts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contractsService: ContractsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'status', enum: ContractStatus, required: false })
  @ApiOperation({ summary: 'Danh sách hợp đồng thuê phòng' })
  findAll(
    @Query('propertyId') propertyId?: string,
    @Query('status') status?: ContractStatus,
  ) {
    return this.contractsService.findAll(propertyId, status);
  }

  @Get('my-contract')
  @Roles(UserRole.TENANT)
  @ApiOperation({ summary: 'Người thuê xem hợp đồng hiện tại của mình' })
  findMyContract(@CurrentUser() user: AuthUser) {
    return this.contractsService.findMyContract(user.userId);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Chi tiết hợp đồng' })
  findOne(@Param('id') id: string) {
    return this.contractsService.findOne(id);
  }

  @Post()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Tạo hợp đồng thuê mới và chuyển phòng sang Đang thuê' })
  create(@Body() dto: CreateContractDto) {
    return this.contractsService.create(dto);
  }

  @Post(':id/tenants')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Thêm người ở ghép vào hợp đồng' })
  addTenant(@Param('id') id: string, @Body() dto: AddContractTenantDto) {
    return this.contractsService.addTenant(id, dto);
  }

  @Delete(':id/tenants/:tenantId')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Gỡ người ở ghép khỏi hợp đồng' })
  removeTenant(
    @Param('id') id: string,
    @Param('tenantId') tenantId: string,
  ) {
    return this.contractsService.removeTenant(id, tenantId);
  }

  @Post(':id/terminate')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Thanh lý hợp đồng và trả phòng về Trống' })
  terminate(@Param('id') id: string, @Body() dto: TerminateContractDto) {
    return this.contractsService.terminate(id, dto);
  }
}
