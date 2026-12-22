import { BadRequestException } from '@nestjs/common';
import { ContractStatus, RoomStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ContractsService } from './contracts.service.js';

describe('ContractsService', () => {
  const txMock = {
    contract: {
      create: vi.fn(),
      update: vi.fn(),
    },
    room: {
      update: vi.fn(),
    },
    contractTenant: {
      updateMany: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockPrisma = {
    room: {
      findUnique: vi.fn(),
    },
    tenant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    contract: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findFirst: vi.fn(),
    },
    $transaction: vi.fn((fn: (tx: typeof txMock) => unknown) => fn(txMock)),
  };

  let service: ContractsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ContractsService(mockPrisma as never);
  });

  it('blocks creating contract for an already OCCUPIED room', async () => {
    mockPrisma.room.findUnique.mockResolvedValue({
      id: 'r1',
      status: RoomStatus.OCCUPIED,
      contracts: [],
      property: { code: 'KHU-A' },
    });

    await expect(
      service.create({
        roomId: 'r1',
        startDate: '2026-12-22',
        rentPrice: 3500000,
        representativeTenantId: 't1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces room maxOccupants limit when creating contract', async () => {
    mockPrisma.room.findUnique.mockResolvedValue({
      id: 'r1',
      code: 'P102',
      status: RoomStatus.AVAILABLE,
      maxOccupants: 1,
      contracts: [],
      property: { code: 'KHU-A' },
    });

    await expect(
      service.create({
        roomId: 'r1',
        startDate: '2026-12-22',
        rentPrice: 3500000,
        representativeTenantId: 't1',
        coTenantIds: ['t2'],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('creates contract and marks room as OCCUPIED inside transaction', async () => {
    mockPrisma.room.findUnique.mockResolvedValue({
      id: 'r1',
      code: 'P102',
      status: RoomStatus.AVAILABLE,
      maxOccupants: 2,
      contracts: [],
      property: { code: 'KHU-A' },
    });
    mockPrisma.tenant.findMany.mockResolvedValue([{ id: 't1' }]);
    mockPrisma.contract.findUnique.mockResolvedValue(null);
    txMock.contract.create.mockResolvedValue({
      id: 'c1',
      status: ContractStatus.ACTIVE,
    });

    const res = await service.create({
      roomId: 'r1',
      contractCode: 'HD-TEST-01',
      startDate: '2026-12-22',
      rentPrice: 3200000,
      representativeTenantId: 't1',
    });

    expect(res).toEqual({ id: 'c1', status: ContractStatus.ACTIVE });
    expect(txMock.room.update).toHaveBeenCalledWith({
      where: { id: 'r1' },
      data: { status: RoomStatus.OCCUPIED },
    });
  });

  it('terminates active contract and sets room back to AVAILABLE', async () => {
    mockPrisma.contract.findUnique.mockResolvedValue({
      id: 'c1',
      roomId: 'r1',
      status: ContractStatus.ACTIVE,
      tenants: [],
      room: { maxOccupants: 2 },
    });
    txMock.contract.update.mockResolvedValue({
      id: 'c1',
      status: ContractStatus.TERMINATED,
    });

    const res = await service.terminate('c1', {});
    expect(res.status).toBe(ContractStatus.TERMINATED);
    expect(txMock.room.update).toHaveBeenCalledWith({
      where: { id: 'r1' },
      data: { status: RoomStatus.AVAILABLE },
    });
  });
});
