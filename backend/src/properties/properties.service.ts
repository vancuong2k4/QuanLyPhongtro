import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, RoomStatus, ServiceCalcType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePropertyDto } from './dto/create-property.dto.js';
import { UpdatePropertyDto } from './dto/update-property.dto.js';
import { UpsertServiceDto } from './dto/upsert-service.dto.js';

const DEFAULT_SERVICES = [
  {
    code: 'ELECT',
    name: 'Tiền điện',
    unit: 'kWh',
    calcType: ServiceCalcType.METER,
    unitPrice: 3500,
  },
  {
    code: 'WATER',
    name: 'Tiền nước',
    unit: 'm3',
    calcType: ServiceCalcType.METER,
    unitPrice: 18000,
  },
  {
    code: 'WIFI',
    name: 'Internet Wifi',
    unit: 'Phòng/tháng',
    calcType: ServiceCalcType.FIXED_ROOM,
    unitPrice: 100000,
  },
  {
    code: 'TRASH',
    name: 'Vệ sinh & Rác',
    unit: 'Người/tháng',
    calcType: ServiceCalcType.PER_PERSON,
    unitPrice: 30000,
  },
];

@Injectable()
export class PropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.property.findMany({
      include: {
        _count: {
          select: { rooms: true },
        },
        serviceConfigs: {
          where: { isActive: true },
          orderBy: { code: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findOne(id: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        rooms: { orderBy: [{ floor: 'asc' }, { code: 'asc' }] },
        serviceConfigs: { orderBy: { code: 'asc' } },
      },
    });
    if (!property) {
      throw new NotFoundException('Không tìm thấy khu trọ');
    }
    return property;
  }

  async create(dto: CreatePropertyDto) {
    const existing = await this.prisma.property.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      throw new ConflictException(`Mã khu trọ "${dto.code}" đã tồn tại`);
    }

    return this.prisma.property.create({
      data: {
        ...dto,
        serviceConfigs: {
          create: DEFAULT_SERVICES,
        },
      },
      include: {
        _count: { select: { rooms: true } },
        serviceConfigs: true,
      },
    });
  }

  async update(id: string, dto: UpdatePropertyDto) {
    await this.findOne(id);
    return this.prisma.property.update({
      where: { id },
      data: dto,
      include: {
        _count: { select: { rooms: true } },
        serviceConfigs: { orderBy: { code: 'asc' } },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    const occupiedOrActiveCount = await this.prisma.room.count({
      where: {
        propertyId: id,
        OR: [
          { status: RoomStatus.OCCUPIED },
          { contracts: { some: { status: ContractStatus.ACTIVE } } },
        ],
      },
    });

    if (occupiedOrActiveCount > 0) {
      throw new BadRequestException(
        'Không thể xóa khu trọ đang có phòng thuê hoặc hợp đồng hoạt động',
      );
    }

    return this.prisma.property.delete({ where: { id } });
  }

  async upsertService(propertyId: string, dto: UpsertServiceDto) {
    await this.findOne(propertyId);
    return this.prisma.serviceConfig.upsert({
      where: {
        propertyId_code: { propertyId, code: dto.code },
      },
      update: {
        name: dto.name,
        unit: dto.unit,
        calcType: dto.calcType,
        unitPrice: dto.unitPrice,
        isActive: dto.isActive ?? true,
      },
      create: {
        propertyId,
        code: dto.code,
        name: dto.name,
        unit: dto.unit,
        calcType: dto.calcType,
        unitPrice: dto.unitPrice,
        isActive: dto.isActive ?? true,
      },
    });
  }
}
