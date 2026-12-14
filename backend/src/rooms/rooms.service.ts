import { Injectable } from '@nestjs/common';
import { RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRoomDto } from './dto/create-room.dto.js';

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
        contracts: {
          where: { status: 'ACTIVE' },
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

  create(dto: CreateRoomDto) {
    return this.prisma.room.create({ data: dto });
  }
}
