import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreatePropertyDto } from './dto/create-property.dto.js';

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
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  findOne(id: string) {
    return this.prisma.property.findUniqueOrThrow({
      where: { id },
      include: {
        rooms: { orderBy: [{ floor: 'asc' }, { code: 'asc' }] },
        serviceConfigs: true,
      },
    });
  }

  create(dto: CreatePropertyDto) {
    return this.prisma.property.create({
      data: dto,
    });
  }
}
