import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const SAFE_FILENAME_PATTERN = /^[a-zA-Z0-9._-]+$/;

@Injectable()
export class UploadsService {
  readonly uploadRoot = join(process.cwd(), 'uploads');

  async saveImage(file?: UploadedImageFile) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn tệp ảnh để tải lên');
    }

    const ext = ALLOWED_MIME_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException(
        'Chỉ hỗ trợ định dạng ảnh JPG, PNG hoặc WEBP',
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Kích thước ảnh tối đa 5MB');
    }

    await mkdir(this.uploadRoot, { recursive: true });
    const filename = `${Date.now()}-${randomUUID()}${ext}`;
    await writeFile(join(this.uploadRoot, filename), file.buffer);

    return {
      filename,
      url: `/api/v1/uploads/${filename}`,
      size: file.size,
      mimetype: file.mimetype,
    };
  }

  resolveSafeFilePath(filename: string): string {
    if (!SAFE_FILENAME_PATTERN.test(filename) || filename.includes('..')) {
      throw new BadRequestException('Tên tệp không hợp lệ');
    }

    const fullPath = join(this.uploadRoot, filename);
    if (!existsSync(fullPath)) {
      throw new NotFoundException('Không tìm thấy tệp ảnh');
    }
    return fullPath;
  }
}
