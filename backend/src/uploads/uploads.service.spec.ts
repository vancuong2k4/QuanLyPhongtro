import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { UploadsService } from './uploads.service.js';

describe('UploadsService', () => {
  let service: UploadsService;

  beforeEach(() => {
    service = new UploadsService();
  });

  it('rejects missing file or unsupported mime type', async () => {
    await expect(service.saveImage(undefined)).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.saveImage({
        originalname: 'script.sh',
        mimetype: 'application/x-sh',
        size: 100,
        buffer: Buffer.from('echo hi'),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects files exceeding 5MB', async () => {
    await expect(
      service.saveImage({
        originalname: 'huge.png',
        mimetype: 'image/png',
        size: 6 * 1024 * 1024,
        buffer: Buffer.alloc(10),
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('blocks path traversal filenames and throws NotFoundException for missing valid name', () => {
    expect(() => service.resolveSafeFilePath('../.env')).toThrow(
      BadRequestException,
    );
    expect(() => service.resolveSafeFilePath('nonexistent-file.png')).toThrow(
      NotFoundException,
    );
  });
});
