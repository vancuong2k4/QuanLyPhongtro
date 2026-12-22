import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ContractStatus, TicketStatus, UserRole } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TicketsService } from './tickets.service.js';

describe('TicketsService', () => {
  const mockPrisma = {
    tenant: { findUnique: vi.fn() },
    room: { findUnique: vi.fn() },
    maintenanceTicket: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  let service: TicketsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new TicketsService(mockPrisma as never);
  });

  it('auto-resolves tenant active room when creating ticket without roomId', async () => {
    mockPrisma.tenant.findUnique.mockResolvedValue({
      id: 't1',
      contracts: [{ contract: { roomId: 'r101', status: ContractStatus.ACTIVE } }],
    });
    mockPrisma.maintenanceTicket.create.mockResolvedValue({ id: 'tk1', roomId: 'r101' });

    const res = await service.createTicket(
      { userId: 'u1', phone: '0900', role: UserRole.TENANT },
      { title: 'Hỏng vòi nước', description: 'Rỉ nước bồn rửa' },
    );

    expect(res).toEqual({ id: 'tk1', roomId: 'r101' });
  });

  it('forbids tenant from submitting ticket for another room', async () => {
    mockPrisma.tenant.findUnique.mockResolvedValue({
      id: 't1',
      contracts: [{ contract: { roomId: 'r101', status: ContractStatus.ACTIVE } }],
    });

    await expect(
      service.createTicket(
        { userId: 'u1', phone: '0900', role: UserRole.TENANT },
        { roomId: 'r999', title: 'Test', description: 'Test' },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('sets resolvedAt when updating ticket status to RESOLVED and throws if missing', async () => {
    mockPrisma.maintenanceTicket.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.updateTicket('missing', { status: TicketStatus.RESOLVED }),
    ).rejects.toThrow(NotFoundException);

    mockPrisma.maintenanceTicket.findUnique.mockResolvedValueOnce({
      id: 'tk1',
      resolvedAt: null,
    });
    mockPrisma.maintenanceTicket.update.mockResolvedValue({
      id: 'tk1',
      status: TicketStatus.RESOLVED,
      repairCost: 150000,
    });

    await service.updateTicket('tk1', {
      status: TicketStatus.RESOLVED,
      repairCost: 150000,
    });

    expect(mockPrisma.maintenanceTicket.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: TicketStatus.RESOLVED,
          repairCost: 150000,
          resolvedAt: expect.any(Date),
        }),
      }),
    );
  });
});
