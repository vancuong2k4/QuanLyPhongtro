import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseDto } from './dto/update-expense.dto.js';

function getMonthDateRange(month: string): { start: Date; end: Date } {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new BadRequestException('month phải có định dạng YYYY-MM');
  }
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  return {
    start: new Date(Date.UTC(year, monthIdx, 1)),
    end: new Date(Date.UTC(year, monthIdx + 1, 1)),
  };
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(propertyId?: string, month?: string, category?: string) {
    const range = month ? getMonthDateRange(month) : null;

    return this.prisma.expense.findMany({
      where: {
        ...(propertyId ? { propertyId } : {}),
        ...(category ? { category } : {}),
        ...(range ? { expenseDate: { gte: range.start, lt: range.end } } : {}),
      },
      include: {
        property: { select: { id: true, name: true, code: true } },
      },
      orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(dto: CreateExpenseDto) {
    const property = await this.prisma.property.findUnique({
      where: { id: dto.propertyId },
    });
    if (!property) {
      throw new NotFoundException('Không tìm thấy khu trọ');
    }

    return this.prisma.expense.create({
      data: {
        propertyId: dto.propertyId,
        category: dto.category.trim(),
        title: dto.title.trim(),
        amount: dto.amount,
        expenseDate: new Date(dto.expenseDate),
        note: dto.note?.trim() || null,
      },
      include: {
        property: { select: { id: true, name: true, code: true } },
      },
    });
  }

  async update(id: string, dto: UpdateExpenseDto) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy khoản chi');
    }

    return this.prisma.expense.update({
      where: { id },
      data: {
        ...(dto.category !== undefined ? { category: dto.category.trim() } : {}),
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.amount !== undefined ? { amount: dto.amount } : {}),
        ...(dto.expenseDate !== undefined
          ? { expenseDate: new Date(dto.expenseDate) }
          : {}),
        ...(dto.note !== undefined ? { note: dto.note?.trim() || null } : {}),
      },
      include: {
        property: { select: { id: true, name: true, code: true } },
      },
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy khoản chi');
    }
    return this.prisma.expense.delete({ where: { id } });
  }

  async getProfitReport(month: string, propertyId?: string) {
    const { start, end } = getMonthDateRange(month);

    const [invoices, payments, expenses, tickets] = await Promise.all([
      this.prisma.invoice.findMany({
        where: {
          billingMonth: month,
          ...(propertyId ? { contract: { room: { propertyId } } } : {}),
        },
        select: { totalAmount: true },
      }),
      this.prisma.payment.findMany({
        where: {
          paidAt: { gte: start, lt: end },
          ...(propertyId
            ? { invoice: { contract: { room: { propertyId } } } }
            : {}),
        },
        select: { amount: true },
      }),
      this.prisma.expense.findMany({
        where: {
          expenseDate: { gte: start, lt: end },
          ...(propertyId ? { propertyId } : {}),
        },
        select: { category: true, amount: true },
      }),
      this.prisma.maintenanceTicket.findMany({
        where: {
          repairCost: { gt: 0 },
          ...(propertyId ? { room: { propertyId } } : {}),
          OR: [
            { resolvedAt: { gte: start, lt: end } },
            { resolvedAt: null, createdAt: { gte: start, lt: end } },
          ],
        },
        select: { repairCost: true },
      }),
    ]);

    const billedAmount = invoices.reduce((s, i) => s + i.totalAmount, 0);
    const collectedRevenue = payments.reduce((s, p) => s + p.amount, 0);
    const operatingExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const repairCosts = tickets.reduce((s, t) => s + t.repairCost, 0);
    const netProfit = collectedRevenue - operatingExpenses - repairCosts;

    const categoryTotals: Record<string, number> = {};
    for (const exp of expenses) {
      categoryTotals[exp.category] =
        (categoryTotals[exp.category] ?? 0) + exp.amount;
    }

    return {
      month,
      billedAmount,
      collectedRevenue,
      operatingExpenses,
      repairCosts,
      netProfit,
      byCategory: Object.entries(categoryTotals).map(([category, amount]) => ({
        category,
        amount,
      })),
    };
  }
}
