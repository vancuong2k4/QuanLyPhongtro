import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExpensesService } from './expenses.service.js';

describe('ExpensesService', () => {
  const mockPrisma = {
    property: { findUnique: vi.fn() },
    expense: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    invoice: { findMany: vi.fn() },
    payment: { findMany: vi.fn() },
    maintenanceTicket: { findMany: vi.fn() },
  };

  let service: ExpensesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ExpensesService(mockPrisma as never);
  });

  it('throws NotFoundException when creating expense for missing property', async () => {
    mockPrisma.property.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        propertyId: 'bad',
        category: 'ELECTRIC_MAIN',
        title: 'EVN',
        amount: 500000,
        expenseDate: '2026-12-20',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('rejects invalid month format on profit report', async () => {
    await expect(service.getProfitReport('2026/12')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('aggregates collected revenue, operating expenses, repair costs, and net profit', async () => {
    mockPrisma.invoice.findMany.mockResolvedValue([
      { totalAmount: 4000000 },
      { totalAmount: 3500000 },
    ]);
    mockPrisma.payment.findMany.mockResolvedValue([
      { amount: 4000000 },
      { amount: 2000000 },
    ]);
    mockPrisma.expense.findMany.mockResolvedValue([
      { category: 'ELECTRIC_MAIN', amount: 1200000 },
      { category: 'INTERNET', amount: 300000 },
    ]);
    mockPrisma.maintenanceTicket.findMany.mockResolvedValue([
      { repairCost: 250000 },
    ]);

    const report = await service.getProfitReport('2026-12');

    expect(report.billedAmount).toBe(7500000);
    expect(report.collectedRevenue).toBe(6000000);
    expect(report.operatingExpenses).toBe(1500000);
    expect(report.repairCosts).toBe(250000);
    expect(report.netProfit).toBe(4250000);
    expect(report.byCategory).toEqual([
      { category: 'ELECTRIC_MAIN', amount: 1200000 },
      { category: 'INTERNET', amount: 300000 },
    ]);
  });
});
