import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  ContractStatus,
  InvoiceStatus,
  ServiceCalcType,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { BulkMeterReadingsDto } from './dto/bulk-meter-readings.dto.js';

function getPreviousMonth(billingMonth: string): string {
  const [yearStr, monthStr] = billingMonth.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (month === 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

export function computeMeterUsage(
  oldIndex: number,
  newIndex: number,
  isMeterReset: boolean,
): number {
  if (isMeterReset) {
    return Math.max(0, newIndex);
  }
  return Math.max(0, newIndex - oldIndex);
}

@Injectable()
export class BillingService {
  constructor(private readonly prisma: PrismaService) {}

  async getAdminSummary(propertyId?: string) {
    const roomWhere = propertyId ? { propertyId } : {};
    const [totalRooms, occupiedRooms, unpaidInvoices] = await Promise.all([
      this.prisma.room.count({ where: roomWhere }),
      this.prisma.room.count({ where: { ...roomWhere, status: 'OCCUPIED' } }),
      this.prisma.invoice.findMany({
        where: {
          status: {
            in: [
              InvoiceStatus.UNPAID,
              InvoiceStatus.PARTIAL,
              InvoiceStatus.OVERDUE,
            ],
          },
          ...(propertyId
            ? { contract: { room: { propertyId } } }
            : {}),
        },
        select: { totalAmount: true, paidAmount: true },
      }),
    ]);

    const totalReceivable = unpaidInvoices.reduce(
      (sum, inv) => sum + (inv.totalAmount - inv.paidAmount),
      0,
    );

    return {
      totalRooms,
      occupiedRooms,
      availableRooms: totalRooms - occupiedRooms,
      occupancyRate:
        totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
      unpaidInvoiceCount: unpaidInvoices.length,
      totalReceivable,
    };
  }

  async getMeterGrid(propertyId: string, billingMonth: string) {
    if (!/^\d{4}-\d{2}$/.test(billingMonth)) {
      throw new BadRequestException('billingMonth phải có định dạng YYYY-MM');
    }

    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        serviceConfigs: {
          where: { isActive: true, calcType: ServiceCalcType.METER },
          orderBy: { code: 'asc' },
        },
      },
    });
    if (!property) {
      throw new NotFoundException('Không tìm thấy khu trọ');
    }

    const prevMonth = getPreviousMonth(billingMonth);
    const rooms = await this.prisma.room.findMany({
      where: { propertyId },
      include: {
        contracts: {
          where: { status: ContractStatus.ACTIVE },
          include: {
            tenants: {
              include: {
                tenant: { select: { fullName: true, phone: true } },
              },
              orderBy: { isRepresentative: 'desc' },
            },
          },
        },
        meterReadings: {
          where: { billingMonth: { in: [billingMonth, prevMonth] } },
        },
      },
      orderBy: [{ floor: 'asc' }, { code: 'asc' }],
    });

    return {
      propertyId: property.id,
      propertyName: property.name,
      billingMonth,
      prevMonth,
      services: property.serviceConfigs,
      rows: rooms.map((room) => {
        const rep = room.contracts[0]?.tenants[0]?.tenant ?? null;
        const cells = property.serviceConfigs.map((svc) => {
          const current = room.meterReadings.find(
            (m) => m.serviceId === svc.id && m.billingMonth === billingMonth,
          );
          const previous = room.meterReadings.find(
            (m) => m.serviceId === svc.id && m.billingMonth === prevMonth,
          );

          const oldIndex = current
            ? current.oldIndex
            : (previous?.newIndex ?? 0);
          const newIndex = current ? current.newIndex : oldIndex;
          const isMeterReset = current?.isMeterReset ?? false;
          const prevUsage = previous
            ? computeMeterUsage(
                previous.oldIndex,
                previous.newIndex,
                previous.isMeterReset,
              )
            : null;

          return {
            serviceId: svc.id,
            serviceCode: svc.code,
            serviceName: svc.name,
            unit: svc.unit,
            unitPrice: svc.unitPrice,
            oldIndex,
            newIndex,
            isMeterReset,
            recorded: Boolean(current),
            prevUsage,
          };
        });

        return {
          roomId: room.id,
          roomCode: room.code,
          floor: room.floor,
          status: room.status,
          tenantName: rep?.fullName ?? null,
          cells,
        };
      }),
    };
  }

  async bulkUpsertMeters(userId: string, dto: BulkMeterReadingsDto) {
    for (const item of dto.readings) {
      if (!item.isMeterReset && item.newIndex < item.oldIndex) {
        throw new BadRequestException(
          'Chỉ số mới không được nhỏ hơn chỉ số cũ (trừ khi bật cờ Thay đồng hồ)',
        );
      }
    }

    const saved = await this.prisma.$transaction(
      dto.readings.map((item) =>
        this.prisma.meterReading.upsert({
          where: {
            roomId_serviceId_billingMonth: {
              roomId: item.roomId,
              serviceId: item.serviceId,
              billingMonth: dto.billingMonth,
            },
          },
          update: {
            oldIndex: item.oldIndex,
            newIndex: item.newIndex,
            isMeterReset: item.isMeterReset ?? false,
            proofImageUrl: item.proofImageUrl ?? null,
            recordedBy: userId,
            recordedAt: new Date(),
          },
          create: {
            roomId: item.roomId,
            serviceId: item.serviceId,
            billingMonth: dto.billingMonth,
            oldIndex: item.oldIndex,
            newIndex: item.newIndex,
            isMeterReset: item.isMeterReset ?? false,
            proofImageUrl: item.proofImageUrl ?? null,
            recordedBy: userId,
          },
        }),
      ),
    );

    return {
      billingMonth: dto.billingMonth,
      updatedCount: saved.length,
    };
  }

  async getMyInvoices(userId: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { userId },
    });
    if (!tenant) {
      return [];
    }

    const invoices = await this.prisma.invoice.findMany({
      where: {
        status: { not: InvoiceStatus.DRAFT },
        contract: {
          tenants: { some: { tenantId: tenant.id } },
        },
      },
      include: {
        items: true,
        contract: {
          include: {
            room: {
              include: { property: true },
            },
          },
        },
      },
      orderBy: { billingMonth: 'desc' },
    });

    return invoices.map((inv) => {
      const prop = inv.contract.room.property;
      const remaining = Math.max(0, inv.totalAmount - inv.paidAmount);
      const vietQrUrl =
        prop.bankBin && prop.bankAccountNo && remaining > 0
          ? `https://img.vietqr.io/image/${prop.bankBin}-${prop.bankAccountNo}-compact2.png?amount=${remaining}&addInfo=${encodeURIComponent(inv.transferNote ?? inv.invoiceCode)}&accountName=${encodeURIComponent(prop.bankAccountName ?? '')}`
          : null;

      return {
        ...inv,
        remainingAmount: remaining,
        vietQrUrl,
      };
    });
  }
}
