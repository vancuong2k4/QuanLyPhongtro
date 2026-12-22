import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PropertiesService } from './properties.service.js';

describe('PropertiesService', () => {
  const mockPrisma = {
    property: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    room: {
      count: vi.fn(),
    },
    serviceConfig: {
      upsert: vi.fn(),
    },
  };

  let service: PropertiesService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new PropertiesService(mockPrisma as never);
  });

  it('throws NotFoundException when property does not exist', async () => {
    mockPrisma.property.findUnique.mockResolvedValue(null);
    await expect(service.findOne('missing-id')).rejects.toThrow(NotFoundException);
  });

  it('creates property with 4 default services when code is unique', async () => {
    mockPrisma.property.findUnique.mockResolvedValue(null);
    mockPrisma.property.create.mockResolvedValue({ id: 'p1', code: 'KHU-C' });

    const res = await service.create({
      name: 'Khu C',
      code: 'KHU-C',
      address: '100 Điện Biên Phủ',
    });

    expect(res).toEqual({ id: 'p1', code: 'KHU-C' });
    expect(mockPrisma.property.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          code: 'KHU-C',
          serviceConfigs: {
            create: expect.arrayContaining([
              expect.objectContaining({ code: 'ELECT' }),
              expect.objectContaining({ code: 'WATER' }),
              expect.objectContaining({ code: 'WIFI' }),
              expect.objectContaining({ code: 'TRASH' }),
            ]),
          },
        }),
      }),
    );
  });

  it('throws ConflictException when creating duplicate property code', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({ id: 'p1', code: 'KHU-A' });

    await expect(
      service.create({ name: 'Khu A', code: 'KHU-A', address: 'HCM' }),
    ).rejects.toThrow(ConflictException);
  });

  it('blocks deletion when property has occupied rooms or active contracts', async () => {
    mockPrisma.property.findUnique.mockResolvedValue({ id: 'p1' });
    mockPrisma.room.count.mockResolvedValue(2);

    await expect(service.remove('p1')).rejects.toThrow(BadRequestException);
    expect(mockPrisma.property.delete).not.toHaveBeenCalled();
  });
});
