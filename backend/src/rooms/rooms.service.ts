import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAssetDto } from './dto/create-asset.dto.js';
import { CreateRoomDto } from './dto/create-room.dto.js';
import { UpdateRoomDto } from './dto/update-room.dto.js';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(propertyId?: string, status?: RoomStatus) {
    return this.prisma.room.findMany({
      where: {
        ...(propertyId ? { propertyId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        property: { select: { id: true, name: true, code: true } },
        _count: { select: { assets: true } },
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          include: {
            tenants: {
              include: {
                tenant: { select: { id: true, fullName: true, phone: true } },
              },
            },
          },
        },
      },
      orderBy: [{ propertyId: 'asc' }, { floor: 'asc' }, { code: 'asc' }],
    });
  }

  async findOne(id: string) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: {
        property: true,
        assets: { orderBy: { createdAt: 'asc' } },
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          include: {
            tenants: {
              include: { tenant: true },
            },
          },
        },
        meterReadings: {
          orderBy: { billingMonth: 'desc' },
          take: 6,
          include: { service: { select: { code: true, name: true, unit: true } } },
        },
      },
    });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng');
    }
    return room;
  }

  async create(dto: CreateRoomDto) {
    const property = await this.prisma.property.findUnique({
      where: { id: dto.propertyId },
    });
    if (!property) {
      throw new NotFoundException('Khu trọ không tồn tại');
    }

    const duplicate = await this.prisma.room.findUnique({
      where: {
        propertyId_code: { propertyId: dto.propertyId, code: dto.code },
      },
    });
    if (duplicate) {
      throw new ConflictException(
        `Phòng "${dto.code}" đã tồn tại trong khu trọ này`,
      );
    }

    return this.prisma.room.create({
      data: dto,
      include: {
        property: { select: { id: true, name: true, code: true } },
        _count: { select: { assets: true } },
      },
    });
  }

  async update(id: string, dto: UpdateRoomDto) {
    const existing = await this.findOne(id);

    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.room.findUnique({
        where: {
          propertyId_code: { propertyId: existing.propertyId, code: dto.code },
        },
      });
      if (duplicate) {
        throw new ConflictException(
          `Phòng "${dto.code}" đã tồn tại trong khu trọ này`,
        );
      }
    }

    return this.prisma.room.update({
      where: { id },
      data: dto,
      include: {
        property: { select: { id: true, name: true, code: true } },
        _count: { select: { assets: true } },
      },
    });
  }

  async remove(id: string) {
    const room = await this.findOne(id);
    if (room.status === RoomStatus.OCCUPIED || room.contracts.length > 0) {
      throw new BadRequestException(
        'Không thể xóa phòng đang có khách thuê hoặc hợp đồng hoạt động',
      );
    }

    const totalContracts = await this.prisma.contract.count({
      where: { roomId: id },
    });
    if (totalContracts > 0) {
      throw new BadRequestException(
        'Phòng đã từng phát sinh hợp đồng, vui lòng chuyển sang trạng thái Bảo trì thay vì xóa',
      );
    }

    return this.prisma.room.delete({ where: { id } });
  }

  async addAsset(roomId: string, dto: CreateAssetDto) {
    await this.findOne(roomId);
    return this.prisma.roomAsset.create({
      data: {
        roomId,
        name: dto.name,
        quantity: dto.quantity ?? 1,
        condition: dto.condition ?? 'Tốt',
        notes: dto.notes,
      },
    });
  }

  async removeAsset(roomId: string, assetId: string) {
    const asset = await this.prisma.roomAsset.findFirst({
      where: { id: assetId, roomId },
    });
    if (!asset) {
      throw new NotFoundException('Không tìm thấy tài sản trong phòng này');
    }
    return this.prisma.roomAsset.delete({ where: { id: assetId } });
  }
}
