import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateContractDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @ApiPropertyOptional({ example: 'HD-KHU-A-P102' })
  @IsOptional()
  @IsString()
  contractCode?: string;

  @ApiProperty({ example: '2026-12-22' })
  @IsDateString()
  startDate!: string;

  @ApiPropertyOptional({ example: '2027-12-22' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiProperty({ example: 3500000 })
  @IsInt()
  @Min(0)
  rentPrice!: number;

  @ApiPropertyOptional({ default: 0, example: 3500000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  depositAmount?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  paymentCycle?: number;

  @ApiProperty({ description: 'ID khách thuê đại diện ký hợp đồng' })
  @IsString()
  @IsNotEmpty()
  representativeTenantId!: string;

  @ApiPropertyOptional({ type: [String], description: 'ID người ở ghép thêm' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  coTenantIds?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
