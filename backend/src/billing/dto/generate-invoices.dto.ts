import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, Matches } from 'class-validator';

export class GenerateInvoicesDto {
  @ApiPropertyOptional({ description: 'Lọc theo khu trọ (bỏ trống để sinh cho tất cả khu)' })
  @IsOptional()
  @IsString()
  propertyId?: string;

  @ApiProperty({ example: '2026-12' })
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'billingMonth phải có định dạng YYYY-MM' })
  billingMonth!: string;

  @ApiPropertyOptional({ example: '2026-12-25' })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
