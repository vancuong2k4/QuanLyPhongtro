import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ContractStatus,
  InvoiceStatus,
  ServiceCalcType,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { BulkMeterReadingsDto } from './dto/bulk-meter-readings.dto.js';
import { GenerateInvoicesDto } from './dto/generate-invoices.dto.js';
import { RecordPaymentDto } from './dto/record-payment.dto.js';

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

function buildVietQrUrl(params: {
  bankBin?: string | null;
  bankAccountNo?: string | null;
  bankAccountName?: string | null;
  remainingAmount: number;
  transferNote: string;
}): string | null {
  if (!params.bankBin || !params.bankAccountNo || params.remainingAmount <= 0) {
    return null;
  }
  return `https://img.vietqr.io/image/${params.bankBin}-${params.bankAccountNo}-compact2.png?amount=${params.remainingAmount}&addInfo=${encodeURIComponent(params.transferNote)}&accountName=${encodeURIComponent(params.bankAccountName ?? '')}`;
}

function computeDefaultDueDate(
  billingMonth: string,
  billingDay: number,
  dueDays: number,
): Date {
  const [yearStr, monthStr] = billingMonth.split('-');
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const baseDate = new Date(Date.UTC(year, monthIndex, billingDay));
  baseDate.setUTCDate(baseDate.getUTCDate() + dueDays);
  return baseDate;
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
            proofImageUrl: current?.proofImageUrl ?? null,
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

  async listInvoices(
    propertyId?: string,
    billingMonth?: string,
    status?: InvoiceStatus,
  ) {
    const invoices = await this.prisma.invoice.findMany({
      where: {
        ...(billingMonth ? { billingMonth } : {}),
        ...(status ? { status } : {}),
        ...(propertyId ? { contract: { room: { propertyId } } } : {}),
      },
      include: {
        items: true,
        payments: { orderBy: { paidAt: 'desc' } },
        contract: {
          include: {
            room: { include: { property: true } },
            tenants: {
              include: {
                tenant: { select: { id: true, fullName: true, phone: true } },
              },
              orderBy: { isRepresentative: 'desc' },
            },
          },
        },
      },
      orderBy: [{ billingMonth: 'desc' }, { createdAt: 'desc' }],
    });

    return invoices.map((inv) => {
      const prop = inv.contract.room.property;
      const remainingAmount = Math.max(0, inv.totalAmount - inv.paidAmount);
      return {
        ...inv,
        remainingAmount,
        vietQrUrl: buildVietQrUrl({
          bankBin: prop.bankBin,
          bankAccountNo: prop.bankAccountNo,
          bankAccountName: prop.bankAccountName,
          remainingAmount,
          transferNote: inv.transferNote ?? inv.invoiceCode,
        }),
      };
    });
  }

  async generateDraftInvoices(dto: GenerateInvoicesDto) {
    const contracts = await this.prisma.contract.findMany({
      where: {
        status: ContractStatus.ACTIVE,
        ...(dto.propertyId ? { room: { propertyId: dto.propertyId } } : {}),
      },
      include: {
        tenants: true,
        room: {
          include: {
            property: {
              include: {
                serviceConfigs: {
                  where: { isActive: true },
                  orderBy: { code: 'asc' },
                },
              },
            },
          },
        },
      },
    });

    if (contracts.length === 0) {
      return { createdCount: 0, skippedCount: 0, invoices: [] };
    }

    const contractIds = contracts.map((c) => c.id);
    const roomIds = Array.from(new Set(contracts.map((c) => c.roomId)));

    const [existingInvoices, meterReadings] = await Promise.all([
      this.prisma.invoice.findMany({
        where: {
          billingMonth: dto.billingMonth,
          contractId: { in: contractIds },
        },
        select: { contractId: true },
      }),
      this.prisma.meterReading.findMany({
        where: {
          billingMonth: dto.billingMonth,
          roomId: { in: roomIds },
        },
      }),
    ]);

    const existingContractSet = new Set(
      existingInvoices.map((inv) => inv.contractId),
    );
    const monthCompact = dto.billingMonth.replace('-', '');
    const monthShort = `T${Number(dto.billingMonth.split('-')[1])}`;

    const pendingToCreate = contracts.filter(
      (c) => !existingContractSet.has(c.id),
    );

    const createdInvoices = await this.prisma.$transaction(
      pendingToCreate.map((contract) => {
        const room = contract.room;
        const prop = room.property;
        const items: Array<{
          itemName: string;
          quantity: number;
          unitPrice: number;
          totalPrice: number;
          description?: string;
        }> = [
          {
            itemName: `Tiền phòng ${room.code}`,
            quantity: 1,
            unitPrice: contract.rentPrice,
            totalPrice: contract.rentPrice,
            description: `Kỳ ${dto.billingMonth}`,
          },
        ];

        for (const svc of prop.serviceConfigs) {
          if (svc.calcType === ServiceCalcType.METER) {
            const reading = meterReadings.find(
              (m) => m.roomId === room.id && m.serviceId === svc.id,
            );
            if (!reading) continue;
            const usage = computeMeterUsage(
              reading.oldIndex,
              reading.newIndex,
              reading.isMeterReset,
            );
            const totalPrice = Math.round(usage * svc.unitPrice);
            items.push({
              itemName: `${svc.name} (${usage} ${svc.unit})`,
              quantity: usage,
              unitPrice: svc.unitPrice,
              totalPrice,
              description: reading.isMeterReset
                ? `Thay đồng hồ: 0 → ${reading.newIndex}`
                : `${reading.oldIndex} → ${reading.newIndex} ${svc.unit}`,
            });
          } else if (svc.calcType === ServiceCalcType.FIXED_ROOM) {
            items.push({
              itemName: svc.name,
              quantity: 1,
              unitPrice: svc.unitPrice,
              totalPrice: svc.unitPrice,
              description: 'Cố định theo phòng',
            });
          } else if (svc.calcType === ServiceCalcType.PER_PERSON) {
            const occupants = Math.max(1, contract.tenants.length);
            items.push({
              itemName: svc.name,
              quantity: occupants,
              unitPrice: svc.unitPrice,
              totalPrice: occupants * svc.unitPrice,
              description: `${occupants} người × ${svc.unitPrice.toLocaleString('vi-VN')}đ`,
            });
          }
        }

        const totalAmount = items.reduce((sum, i) => sum + i.totalPrice, 0);
        const dueDate = dto.dueDate
          ? new Date(dto.dueDate)
          : computeDefaultDueDate(
              dto.billingMonth,
              prop.billingDay,
              prop.dueDays,
            );

        return this.prisma.invoice.create({
          data: {
            contractId: contract.id,
            invoiceCode: `INV-${monthCompact}-${prop.code}-${room.code}`,
            billingMonth: dto.billingMonth,
            totalAmount,
            paidAmount: 0,
            dueDate,
            status: InvoiceStatus.DRAFT,
            transferNote: `${room.code} ${monthShort}`,
            items: { create: items },
          },
          include: { items: true },
        });
      }),
    );

    return {
      createdCount: createdInvoices.length,
      skippedCount: existingContractSet.size,
      invoices: createdInvoices,
    };
  }

  async publishInvoice(id: string) {
    const invoice = await this.prisma.invoice.findUnique({ where: { id } });
    if (!invoice) {
      throw new NotFoundException('Không tìm thấy hóa đơn');
    }
    if (invoice.status !== InvoiceStatus.DRAFT) {
      throw new BadRequestException('Chỉ có thể phát hành hóa đơn ở trạng thái Nháp');
    }
    return this.prisma.invoice.update({
      where: { id },
      data: {
        status: InvoiceStatus.UNPAID,
        publishedAt: new Date(),
      },
    });
  }

  async publishAllDrafts(propertyId?: string, billingMonth?: string) {
    const result = await this.prisma.invoice.updateMany({
      where: {
        status: InvoiceStatus.DRAFT,
        ...(billingMonth ? { billingMonth } : {}),
        ...(propertyId ? { contract: { room: { propertyId } } } : {}),
      },
      data: {
        status: InvoiceStatus.UNPAID,
        publishedAt: new Date(),
      },
    });

    return { publishedCount: result.count };
  }

  async recordPayment(
    invoiceId: string,
    userId: string,
    dto: RecordPaymentDto,
  ) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException('Không tìm thấy hóa đơn');
    }
    if (invoice.status === InvoiceStatus.DRAFT) {
      throw new BadRequestException(
        'Vui lòng phát hành hóa đơn trước khi ghi nhận thu tiền',
      );
    }
    if (invoice.status === InvoiceStatus.PAID) {
      throw new BadRequestException('Hóa đơn này đã được thanh toán đủ');
    }

    const newPaidAmount = invoice.paidAmount + dto.amount;
    const nextStatus =
      newPaidAmount >= invoice.totalAmount
        ? InvoiceStatus.PAID
        : InvoiceStatus.PARTIAL;

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          invoiceId,
          amount: dto.amount,
          method: dto.method,
          paidAt: dto.paidAt ? new Date(dto.paidAt) : new Date(),
          recordedBy: userId,
          note: dto.note ?? null,
        },
      });

      const updatedInvoice = await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          paidAmount: newPaidAmount,
          status: nextStatus,
        },
        include: { items: true, payments: true },
      });

      return { payment, invoice: updatedInvoice };
    });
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
      return {
        ...inv,
        remainingAmount: remaining,
        vietQrUrl: buildVietQrUrl({
          bankBin: prop.bankBin,
          bankAccountNo: prop.bankAccountNo,
          bankAccountName: prop.bankAccountName,
          remainingAmount: remaining,
          transferNote: inv.transferNote ?? inv.invoiceCode,
        }),
      };
    });
  }
}
