import { BadRequestException, ConflictException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TenantsService } from './tenants.service.js';

describe('TenantsService', () => {
  const txMock = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
    tenant: {
      create: vi.fn(),
      update: vi.fn(),
    },
  };

  const mockPrisma = {
    tenant: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn((fn: (tx: typeof txMock) => unknown) => fn(txMock)),
  };

  let service: TenantsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new TenantsService(mockPrisma as never);
  });

  it('throws ConflictException when phone already exists', async () => {
    mockPrisma.tenant.findUnique.mockResolvedValue({ id: 't1', phone: '0901112222' });

    await expect(
      service.create({ fullName: 'Nguyễn A', phone: '0901112222' }),
    ).rejects.toThrow(ConflictException);
  });

  it('creates tenant and portal User account in transaction when createAccount=true', async () => {
    mockPrisma.tenant.findUnique.mockResolvedValue(null);
    txMock.user.findUnique.mockResolvedValue(null);
    txMock.user.create.mockResolvedValue({ id: 'u1', role: UserRole.TENANT });
    txMock.tenant.create.mockResolvedValue({ id: 't1', userId: 'u1' });

    const res = await service.create({
      fullName: 'Trần B',
      phone: '0903334444',
      createAccount: true,
    });

    expect(txMock.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          phone: '0903334444',
          role: UserRole.TENANT,
        }),
      }),
    );
    expect(res).toEqual({ id: 't1', userId: 'u1' });
  });

  it('blocks deleting tenant who has contract history', async () => {
    mockPrisma.tenant.findUnique.mockResolvedValue({
      id: 't1',
      contracts: [{ id: 'ct1' }],
    });

    await expect(service.remove('t1')).rejects.toThrow(BadRequestException);
    expect(mockPrisma.tenant.delete).not.toHaveBeenCalled();
  });
});
