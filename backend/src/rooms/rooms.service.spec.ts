import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { RoomStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomsService } from './rooms.service.js';

describe('RoomsService', () => {
  const mockPrisma = {
    property: {
      findUnique: vi.fn(),
    },
    room: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    contract: {
      count: vi.fn(),
    },
    roomAsset: {
      create: vi.fn(),
      findFirst: vi.fn(),
      delete: vi.fn(),
    },
  };

  let service: RoomsService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new RoomsService(mockPrisma as never);
  });

  it('throws NotFoundException when creating room for unknown property', async () => {
    mockPrisma.property.findUnique.mockResolvedValue(null);

    await expect(
      service.create({ propertyId: 'bad', code: 'P101', baseRent: 3000000 }),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws ConflictException when room code already exists in property', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({ id: 'prop1' });
    mockPrisma.room.findUnique.mockResolvedValue({ id: 'r1', code: 'P101' });

    await expect(
      service.create({ propertyId: 'prop1', code: 'P101', baseRent: 3000000 }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks deletion when room is OCCUPIED', async () => {
    mockPrisma.room.findUnique.mockResolvedValue({
      id: 'r1',
      status: RoomStatus.OCCUPIED,
      contracts: [],
    });

    await expect(service.remove('r1')).rejects.toThrow(BadRequestException);
    expect(mockPrisma.room.delete).not.toHaveBeenCalled();
  });

  it('allows deletion when room is AVAILABLE and has no contracts', async () => {
    mockPrisma.room.findUnique.mockResolvedValue({
      id: 'r1',
      status: RoomStatus.AVAILABLE,
      contracts: [],
    });
    mockPrisma.contract.count.mockResolvedValue(0);
    mockPrisma.room.delete.mockResolvedValue({ id: 'r1' });

    await service.remove('r1');
    expect(mockPrisma.room.delete).toHaveBeenCalledWith({ where: { id: 'r1' } });
  });
});
