import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, TicketStatus, UserRole } from '@prisma/client';
import { AuthUser } from '../common/decorators/current-user.decorator.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { UpdateTicketDto } from './dto/update-ticket.dto.js';

@Injectable()
export class TicketsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(propertyId?: string, status?: TicketStatus) {
    return this.prisma.maintenanceTicket.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(propertyId ? { room: { propertyId } } : {}),
      },
      include: {
        room: { include: { property: { select: { id: true, name: true, code: true } } } },
        tenant: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findForTenant(userId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { userId } });
    if (!tenant) return [];
    return this.prisma.maintenanceTicket.findMany({
      where: { tenantId: tenant.id },
      include: { room: { select: { id: true, code: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createTicket(user: AuthUser, dto: CreateTicketDto) {
    if (user.role === UserRole.TENANT) {
      const tenant = await this.prisma.tenant.findUnique({
        where: { userId: user.userId },
        include: {
          contracts: {
            where: { contract: { status: ContractStatus.ACTIVE } },
            include: { contract: true },
          },
        },
      });
      if (!tenant) {
        throw new NotFoundException('Không tìm thấy hồ sơ người thuê');
      }

      const activeContracts = tenant.contracts.map((ct) => ct.contract);
      if (activeContracts.length === 0) {
        throw new BadRequestException(
          'Bạn chưa có hợp đồng thuê phòng đang hiệu lực để gửi báo hỏng',
        );
      }

      const targetRoomId = dto.roomId ?? activeContracts[0].roomId;
      const belongsToRoom = activeContracts.some(
        (c) => c.roomId === targetRoomId,
      );
      if (!belongsToRoom) {
        throw new ForbiddenException(
          'Bạn chỉ được phép gửi yêu cầu sửa chữa cho phòng đang thuê',
        );
      }

      return this.prisma.maintenanceTicket.create({
        data: {
          roomId: targetRoomId,
          tenantId: tenant.id,
          title: dto.title,
          description: dto.description,
          priority: dto.priority,
          imageUrls: dto.imageUrls ?? [],
        },
        include: { room: { select: { id: true, code: true } } },
      });
    }

    if (!dto.roomId) {
      throw new BadRequestException('Vui lòng chọn phòng cần sửa chữa');
    }
    const room = await this.prisma.room.findUnique({
      where: { id: dto.roomId },
    });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng');
    }

    return this.prisma.maintenanceTicket.create({
      data: {
        roomId: dto.roomId,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        imageUrls: dto.imageUrls ?? [],
      },
      include: {
        room: { include: { property: { select: { id: true, name: true, code: true } } } },
      },
    });
  }

  async updateTicket(id: string, dto: UpdateTicketDto) {
    const existing = await this.prisma.maintenanceTicket.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy phiếu sự cố');
    }

    const isDoneStatus =
      dto.status === TicketStatus.RESOLVED || dto.status === TicketStatus.CLOSED;
    const isReopened =
      dto.status === TicketStatus.OPEN ||
      dto.status === TicketStatus.IN_PROGRESS;

    return this.prisma.maintenanceTicket.update({
      where: { id },
      data: {
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.repairCost !== undefined ? { repairCost: dto.repairCost } : {}),
        ...(isDoneStatus
          ? { resolvedAt: existing.resolvedAt ?? new Date() }
          : isReopened
            ? { resolvedAt: null }
            : {}),
      },
      include: {
        room: { include: { property: { select: { id: true, name: true, code: true } } } },
        tenant: { select: { id: true, fullName: true, phone: true } },
      },
    });
  }
}
