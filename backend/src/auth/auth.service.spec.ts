import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  };
  const mockJwt = {
    signAsync: vi.fn().mockResolvedValue('jwt-token'),
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(mockPrisma as never, mockJwt as never);
  });

  it('rejects changing password when newPassword equals currentPassword', async () => {
    await expect(
      service.changePassword('u1', {
        currentPassword: 'Password@1',
        newPassword: 'Password@1',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects changing password when currentPassword is incorrect', async () => {
    const hash = await bcrypt.hash('Correct@123', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      passwordHash: hash,
    });

    await expect(
      service.changePassword('u1', {
        currentPassword: 'Wrong@123',
        newPassword: 'NewPass@123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('updates password hash when currentPassword matches', async () => {
    const hash = await bcrypt.hash('Correct@123', 10);
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      passwordHash: hash,
    });
    mockPrisma.user.update.mockResolvedValue({ id: 'u1' });

    const res = await service.changePassword('u1', {
      currentPassword: 'Correct@123',
      newPassword: 'NewPass@123',
    });

    expect(res).toEqual({ message: 'Đổi mật khẩu thành công' });
    expect(mockPrisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'u1' },
        data: expect.objectContaining({ passwordHash: expect.any(String) }),
      }),
    );
  });
});
