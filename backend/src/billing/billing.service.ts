import { Injectable } from '@nestjs/common';
import { InvoiceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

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
