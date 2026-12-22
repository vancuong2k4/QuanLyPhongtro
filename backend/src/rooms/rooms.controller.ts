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
import { RoomStatus, UserRole } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { CreateAssetDto } from './dto/create-asset.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';
import { RoomsService } from './rooms.service.js';

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiQuery({ name: 'propertyId', required: false })
  @ApiQuery({ name: 'status', enum: RoomStatus, required: false })
  @ApiOperation({ summary: 'Danh sách phòng trọ (lọc theo khu & trạng thái)' })
  findAll(
    @Query('propertyId') propertyId?: string,
    @Query('status') status?: RoomStatus,
  ) {
    return this.roomsService.findAll(propertyId, status);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Chi tiết phòng, tài sản và hợp đồng hiện tại' })
  findOne(@Param('id') id: string) {
    return this.roomsService.findOne(id);
  }

  @Post()
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Thêm phòng mới' })
  create(@Body() dto: CreateRoomDto) {
    return this.roomsService.create(dto);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Cập nhật thông tin hoặc trạng thái phòng' })
  update(@Param('id') id: string, @Body() dto: UpdateRoomDto) {
    return this.roomsService.update(id, dto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Xóa phòng (khi chưa có hợp đồng)' })
  remove(@Param('id') id: string) {
    return this.roomsService.remove(id);
  }

  @Post(':id/assets')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Thêm tài sản bàn giao vào phòng' })
  addAsset(@Param('id') id: string, @Body() dto: CreateAssetDto) {
    return this.roomsService.addAsset(id, dto);
  }

  @Delete(':id/assets/:assetId')
  @Roles(UserRole.ADMIN, UserRole.STAFF)
  @ApiOperation({ summary: 'Xóa tài sản khỏi phòng' })
  removeAsset(@Param('id') id: string, @Param('assetId') assetId: string) {
    return this.roomsService.removeAsset(id, assetId);
  }
}
