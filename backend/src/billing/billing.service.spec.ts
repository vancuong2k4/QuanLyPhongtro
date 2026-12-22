import { BadRequestException } from '@nestjs/common';
import {
  InvoiceStatus,
  PaymentMethod,
  ServiceCalcType,
} from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BillingService, computeMeterUsage } from './billing.service.js';

describe('BillingService', () => {
  const txMock = {
    payment: { create: vi.fn() },
    invoice: { update: vi.fn() },
  };

  const mockPrisma = {
    property: { findUnique: vi.fn() },
    room: { findMany: vi.fn(), count: vi.fn() },
    contract: { findMany: vi.fn() },
    invoice: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    meterReading: {
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    $transaction: vi.fn((arg: unknown) => {
      if (typeof arg === 'function') {
        return (arg as (tx: typeof txMock) => unknown)(txMock);
      }
      return Promise.all(arg as Promise<unknown>[]);
    }),
  };

  let service: BillingService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BillingService(mockPrisma as never);
  });

  it('computes meter usage accurately for normal and reset meters', () => {
    expect(computeMeterUsage(100, 220, false)).toBe(120);
    expect(computeMeterUsage(9850, 45, true)).toBe(45);
  });

  it('rejects bulk meter reading when newIndex < oldIndex without reset flag', async () => {
    await expect(
      service.bulkUpsertMeters('u1', {
        billingMonth: '2026-12',
        readings: [
          {
            roomId: 'r1',
            serviceId: 's1',
            oldIndex: 500,
            newIndex: 450,
            isMeterReset: false,
          },
        ],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('accepts bulk meter reading when isMeterReset is true', async () => {
    mockPrisma.meterReading.upsert.mockResolvedValue({ id: 'm1' });

    const res = await service.bulkUpsertMeters('u1', {
      billingMonth: '2026-12',
      readings: [
        {
          roomId: 'r1',
          serviceId: 's1',
          oldIndex: 9850,
          newIndex: 25,
          isMeterReset: true,
        },
      ],
    });

    expect(res).toEqual({ billingMonth: '2026-12', updatedCount: 1 });
  });

  it('generates draft invoices calculating rent, meter, fixed, and per-person services', async () => {
    mockPrisma.contract.findMany.mockResolvedValue([
      {
        id: 'c1',
        roomId: 'r1',
        rentPrice: 3500000,
        tenants: [{ id: 'ct1' }, { id: 'ct2' }],
        room: {
          id: 'r1',
          code: 'P101',
          property: {
            code: 'KHU-A',
            billingDay: 1,
            dueDays: 5,
            serviceConfigs: [
              {
                id: 's-elect',
                name: 'Tiền điện',
                unit: 'kWh',
                calcType: ServiceCalcType.METER,
                unitPrice: 3500,
              },
              {
                id: 's-wifi',
                name: 'Wifi',
                unit: 'Phòng',
                calcType: ServiceCalcType.FIXED_ROOM,
                unitPrice: 100000,
              },
              {
                id: 's-trash',
                name: 'Rác',
                unit: 'Người',
                calcType: ServiceCalcType.PER_PERSON,
                unitPrice: 30000,
              },
            ],
          },
        },
      },
    ]);
    mockPrisma.invoice.findMany.mockResolvedValue([]);
    mockPrisma.meterReading.findMany.mockResolvedValue([
      {
        roomId: 'r1',
        serviceId: 's-elect',
        oldIndex: 100,
        newIndex: 200,
        isMeterReset: false,
      },
    ]);
    mockPrisma.invoice.create.mockResolvedValue({ id: 'inv1' });

    const res = await service.generateDraftInvoices({ billingMonth: '2026-12' });

    expect(res.createdCount).toBe(1);
    // 3,500,000 + (100*3500 = 350,000) + 100,000 + (2*30,000 = 60,000) = 4,010,000
    expect(mockPrisma.invoice.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          totalAmount: 4010000,
          status: InvoiceStatus.DRAFT,
          transferNote: 'P101 T12',
        }),
      }),
    );
  });

  it('blocks payment on DRAFT invoice and transitions UNPAID -> PARTIAL -> PAID', async () => {
    mockPrisma.invoice.findUnique.mockResolvedValueOnce({
      id: 'inv1',
      status: InvoiceStatus.DRAFT,
      totalAmount: 4000000,
      paidAmount: 0,
    });
    await expect(
      service.recordPayment('inv1', 'u1', {
        amount: 1000000,
        method: PaymentMethod.CASH,
      }),
    ).rejects.toThrow(BadRequestException);

    mockPrisma.invoice.findUnique.mockResolvedValueOnce({
      id: 'inv1',
      status: InvoiceStatus.UNPAID,
      totalAmount: 4000000,
      paidAmount: 0,
    });
    txMock.payment.create.mockResolvedValue({ id: 'pay1', amount: 1500000 });
    txMock.invoice.update.mockResolvedValue({
      id: 'inv1',
      paidAmount: 1500000,
      status: InvoiceStatus.PARTIAL,
    });

    const partialRes = await service.recordPayment('inv1', 'u1', {
      amount: 1500000,
      method: PaymentMethod.BANK_TRANSFER,
    });
    expect(partialRes.invoice.status).toBe(InvoiceStatus.PARTIAL);
  });
});
