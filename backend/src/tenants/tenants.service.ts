import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ContractStatus, Prisma, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTenantDto } from './dto/create-tenant.dto.js';
import { UpdateTenantDto } from './dto/update-tenant.dto.js';

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(search?: string, propertyId?: string) {
    const keyword = search?.trim();
    const where: Prisma.TenantWhereInput = {
      ...(keyword
        ? {
            OR: [
              { fullName: { contains: keyword, mode: 'insensitive' } },
              { phone: { contains: keyword, mode: 'insensitive' } },
              { idCardNumber: { contains: keyword, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(propertyId
        ? {
            contracts: {
              some: {
                contract: {
                  status: ContractStatus.ACTIVE,
                  room: { propertyId },
                },
              },
            },
          }
        : {}),
    };

    return this.prisma.tenant.findMany({
      where,
      include: {
        user: { select: { id: true, phone: true, isActive: true } },
        contracts: {
          where: { contract: { status: ContractStatus.ACTIVE } },
          include: {
            contract: {
              include: {
                room: {
                  include: { property: { select: { id: true, name: true, code: true } } },
                },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, phone: true, isActive: true } },
        contracts: {
          include: {
            contract: {
              include: {
                room: { include: { property: true } },
              },
            },
          },
          orderBy: { joinedAt: 'desc' },
        },
      },
    });
    if (!tenant) {
      throw new NotFoundException('Không tìm thấy hồ sơ khách thuê');
    }
    return tenant;
  }

  async create(dto: CreateTenantDto) {
    const duplicatePhone = await this.prisma.tenant.findUnique({
      where: { phone: dto.phone },
    });
    if (duplicatePhone) {
      throw new ConflictException(`Số điện thoại "${dto.phone}" đã tồn tại`);
    }

    if (dto.idCardNumber) {
      const duplicateCccd = await this.prisma.tenant.findUnique({
        where: { idCardNumber: dto.idCardNumber },
      });
      if (duplicateCccd) {
        throw new ConflictException(`Số CCCD "${dto.idCardNumber}" đã tồn tại`);
      }
    }

    const shouldCreateAccount = dto.createAccount ?? false;
    const rawPassword = dto.initialPassword ?? 'Tenant@123';

    return this.prisma.$transaction(async (tx) => {
      let userId: string | undefined;

      if (shouldCreateAccount) {
        const existingUser = await tx.user.findUnique({
          where: { phone: dto.phone },
        });
        if (existingUser) {
          if (existingUser.role !== UserRole.TENANT) {
            throw new ConflictException(
              'Số điện thoại đang thuộc tài khoản quản trị, không thể gán cho người thuê',
            );
          }
          userId = existingUser.id;
        } else {
          const passwordHash = await bcrypt.hash(rawPassword, 10);
          const createdUser = await tx.user.create({
            data: {
              phone: dto.phone,
              fullName: dto.fullName,
              passwordHash,
              role: UserRole.TENANT,
            },
          });
          userId = createdUser.id;
        }
      }

      return tx.tenant.create({
        data: {
          userId,
          fullName: dto.fullName,
          phone: dto.phone,
          idCardNumber: dto.idCardNumber || null,
          hometown: dto.hometown || null,
          licensePlate: dto.licensePlate || null,
          tempResidenceStatus: dto.tempResidenceStatus ?? false,
          notes: dto.notes || null,
        },
        include: {
          user: { select: { id: true, phone: true, isActive: true } },
        },
      });
    });
  }

  async update(id: string, dto: UpdateTenantDto) {
    const existing = await this.findOne(id);

    if (dto.phone && dto.phone !== existing.phone) {
      const dup = await this.prisma.tenant.findUnique({
        where: { phone: dto.phone },
      });
      if (dup) {
        throw new ConflictException(`Số điện thoại "${dto.phone}" đã tồn tại`);
      }
    }

    if (dto.idCardNumber && dto.idCardNumber !== existing.idCardNumber) {
      const dup = await this.prisma.tenant.findUnique({
        where: { idCardNumber: dto.idCardNumber },
      });
      if (dup) {
        throw new ConflictException(`Số CCCD "${dto.idCardNumber}" đã tồn tại`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      let userId = existing.userId ?? undefined;

      if (dto.createAccount && !userId) {
        const phoneToUse = dto.phone ?? existing.phone;
        const existingUser = await tx.user.findUnique({
          where: { phone: phoneToUse },
        });
        if (existingUser) {
          if (existingUser.role !== UserRole.TENANT) {
            throw new ConflictException(
              'Số điện thoại đang thuộc tài khoản quản trị',
            );
          }
          userId = existingUser.id;
        } else {
          const passwordHash = await bcrypt.hash('Tenant@123', 10);
          const createdUser = await tx.user.create({
            data: {
              phone: phoneToUse,
              fullName: dto.fullName ?? existing.fullName,
              passwordHash,
              role: UserRole.TENANT,
            },
          });
          userId = createdUser.id;
        }
      }

      return tx.tenant.update({
        where: { id },
        data: {
          ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
          ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
          ...(dto.idCardNumber !== undefined
            ? { idCardNumber: dto.idCardNumber || null }
            : {}),
          ...(dto.hometown !== undefined
            ? { hometown: dto.hometown || null }
            : {}),
          ...(dto.licensePlate !== undefined
            ? { licensePlate: dto.licensePlate || null }
            : {}),
          ...(dto.tempResidenceStatus !== undefined
            ? { tempResidenceStatus: dto.tempResidenceStatus }
            : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes || null } : {}),
          ...(userId ? { userId } : {}),
        },
        include: {
          user: { select: { id: true, phone: true, isActive: true } },
        },
      });
    });
  }

  async remove(id: string) {
    const tenant = await this.findOne(id);
    if (tenant.contracts.length > 0) {
      throw new BadRequestException(
        'Không thể xóa khách thuê đã từng gắn với hợp đồng',
      );
    }
    return this.prisma.tenant.delete({ where: { id } });
  }
}
