import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(propertyId?: string) {
    return this.prisma.maintenanceTicket.findMany({
      where: propertyId ? { room: { propertyId } } : undefined,
      include: {
        room: { include: { property: { select: { name: true, code: true } } } },
        tenant: { select: { fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findForTenant(userId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { userId } });
    if (!tenant) return [];
    return this.prisma.maintenanceTicket.findMany({
      where: { tenantId: tenant.id },
      include: { room: { select: { code: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createForTenant(userId: string, dto: CreateTicketDto) {
    const tenant = await this.prisma.tenant.findUnique({ where: { userId } });
    return this.prisma.maintenanceTicket.create({
      data: {
        roomId: dto.roomId,
        tenantId: tenant?.id,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
      },
    });
  }
}
