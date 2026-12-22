import {
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  type UploadedImageFile,
  UploadsService,
} from './uploads.service.js';

@ApiTags('Uploads')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @ApiOperation({
    summary: 'Tải ảnh minh chứng đồng hồ điện nước hoặc phiếu sự cố (tối đa 5MB)',
  })
  uploadImage(@UploadedFile() file: UploadedImageFile) {
    return this.uploadsService.saveImage(file);
  }

  @Get(':filename')
  @ApiOperation({ summary: 'Xem ảnh đã tải lên' })
  serveFile(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = this.uploadsService.resolveSafeFilePath(filename);
    return res.sendFile(filePath);
  }
}
