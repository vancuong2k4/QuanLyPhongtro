import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddContractTenantDto } from './dto/add-contract-tenant.dto.js';
import { CreateContractDto } from './dto/create-contract.dto.js';
import { TerminateContractDto } from './dto/terminate-contract.dto.js';

@Injectable()
export class ContractsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(propertyId?: string, status?: ContractStatus) {
    return this.prisma.contract.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(propertyId ? { room: { propertyId } } : {}),
      },
      include: {
        room: {
          include: {
            property: { select: { id: true, name: true, code: true } },
          },
        },
        tenants: {
          include: {
            tenant: {
              select: { id: true, fullName: true, phone: true, idCardNumber: true },
            },
          },
          orderBy: { isRepresentative: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: {
        room: { include: { property: true, assets: true } },
        tenants: {
          include: { tenant: true },
          orderBy: { isRepresentative: 'desc' },
        },
        invoices: {
          orderBy: { billingMonth: 'desc' },
          take: 12,
        },
      },
    });
    if (!contract) {
      throw new NotFoundException('Không tìm thấy hợp đồng');
    }
    return contract;
  }

  async findMyContract(userId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { userId } });
    if (!tenant) {
      return null;
    }

    return this.prisma.contract.findFirst({
      where: {
        tenants: { some: { tenantId: tenant.id } },
      },
      include: {
        room: {
          include: {
            property: {
              select: {
                id: true,
                name: true,
                code: true,
                address: true,
                billingDay: true,
                dueDays: true,
              },
            },
            assets: true,
          },
        },
        tenants: {
          include: {
            tenant: { select: { id: true, fullName: true, phone: true } },
          },
          orderBy: { isRepresentative: 'desc' },
        },
      },
      orderBy: [{ status: 'asc' }, { startDate: 'desc' }],
    });
  }

  async create(dto: CreateContractDto) {
    const room = await this.prisma.room.findUnique({
      where: { id: dto.roomId },
      include: {
        property: { select: { code: true } },
        contracts: { where: { status: ContractStatus.ACTIVE } },
      },
    });
    if (!room) {
      throw new NotFoundException('Không tìm thấy phòng');
    }
    if (
      room.status === RoomStatus.OCCUPIED ||
      room.status === RoomStatus.MAINTENANCE ||
      room.contracts.length > 0
    ) {
      throw new BadRequestException(
        'Phòng hiện không sẵn sàng để lập hợp đồng mới',
      );
    }

    const uniqueTenantIds = Array.from(
      new Set([dto.representativeTenantId, ...(dto.coTenantIds ?? [])]),
    );

    if (uniqueTenantIds.length > room.maxOccupants) {
      throw new BadRequestException(
        `Phòng chỉ cho phép tối đa ${room.maxOccupants} người ở`,
      );
    }

    const foundTenants = await this.prisma.tenant.findMany({
      where: { id: { in: uniqueTenantIds } },
      select: { id: true },
    });
    if (foundTenants.length !== uniqueTenantIds.length) {
      throw new NotFoundException('Một hoặc nhiều khách thuê không tồn tại');
    }

    const contractCode =
      dto.contractCode?.trim() ||
      `HD-${room.property.code}-${room.code}-${Date.now().toString().slice(-4)}`;

    const duplicateCode = await this.prisma.contract.findUnique({
      where: { contractCode },
    });
    if (duplicateCode) {
      throw new ConflictException(`Mã hợp đồng "${contractCode}" đã tồn tại`);
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.contract.create({
        data: {
          roomId: dto.roomId,
          contractCode,
          startDate: new Date(dto.startDate),
          endDate: dto.endDate ? new Date(dto.endDate) : null,
          rentPrice: dto.rentPrice,
          depositAmount: dto.depositAmount ?? 0,
          paymentCycle: dto.paymentCycle ?? 1,
          notes: dto.notes || null,
          tenants: {
            create: uniqueTenantIds.map((tenantId) => ({
              tenantId,
              isRepresentative: tenantId === dto.representativeTenantId,
            })),
          },
        },
        include: {
          room: { include: { property: { select: { id: true, name: true, code: true } } } },
          tenants: { include: { tenant: true } },
        },
      });

      await tx.room.update({
        where: { id: dto.roomId },
        data: { status: RoomStatus.OCCUPIED },
      });

      return created;
    });
  }

  async addTenant(contractId: string, dto: AddContractTenantDto) {
    const contract = await this.findOne(contractId);
    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException('Chỉ có thể thêm người vào hợp đồng đang hiệu lực');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: dto.tenantId },
    });
    if (!tenant) {
      throw new NotFoundException('Không tìm thấy khách thuê');
    }

    const alreadyIn = contract.tenants.some((t) => t.tenantId === dto.tenantId);
    if (alreadyIn) {
      throw new ConflictException('Khách thuê này đã có trong hợp đồng');
    }

    if (contract.tenants.length >= contract.room.maxOccupants) {
      throw new BadRequestException(
        `Phòng đã đạt số người tối đa (${contract.room.maxOccupants})`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.isRepresentative) {
        await tx.contractTenant.updateMany({
          where: { contractId },
          data: { isRepresentative: false },
        });
      }

      return tx.contractTenant.create({
        data: {
          contractId,
          tenantId: dto.tenantId,
          isRepresentative: dto.isRepresentative ?? false,
        },
        include: { tenant: true },
      });
    });
  }

  async removeTenant(contractId: string, tenantId: string) {
    const contract = await this.findOne(contractId);
    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException('Hợp đồng không còn hiệu lực');
    }

    if (contract.tenants.length <= 1) {
      throw new BadRequestException(
        'Hợp đồng phải có ít nhất 1 người thuê. Hãy thanh lý hợp đồng nếu trả phòng.',
      );
    }

    const target = contract.tenants.find((t) => t.tenantId === tenantId);
    if (!target) {
      throw new NotFoundException('Khách thuê không thuộc hợp đồng này');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.contractTenant.delete({
        where: {
          contractId_tenantId: { contractId, tenantId },
        },
      });

      if (target.isRepresentative) {
        const nextTenant = contract.tenants.find((t) => t.tenantId !== tenantId);
        if (nextTenant) {
          await tx.contractTenant.update({
            where: { id: nextTenant.id },
            data: { isRepresentative: true },
          });
        }
      }
    });
  }

  async terminate(contractId: string, dto: TerminateContractDto) {
    const contract = await this.findOne(contractId);
    if (contract.status !== ContractStatus.ACTIVE) {
      throw new BadRequestException('Hợp đồng này đã kết thúc trước đó');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.contract.update({
        where: { id: contractId },
        data: {
          status: ContractStatus.TERMINATED,
          terminatedAt: dto.terminatedAt ? new Date(dto.terminatedAt) : new Date(),
          ...(dto.notes ? { notes: dto.notes } : {}),
        },
      });

      await tx.room.update({
        where: { id: contract.roomId },
        data: { status: RoomStatus.AVAILABLE },
      });

      return updated;
    });
  }
}
