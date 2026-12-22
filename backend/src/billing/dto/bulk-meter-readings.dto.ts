import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class MeterReadingItemDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  serviceId!: string;

  @ApiProperty({ example: 1200 })
  @IsNumber()
  @Min(0)
  oldIndex!: number;

  @ApiProperty({ example: 1320 })
  @IsNumber()
  @Min(0)
  newIndex!: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isMeterReset?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  proofImageUrl?: string;
}

export class BulkMeterReadingsDto {
  @ApiProperty({ example: '2026-12' })
  @IsString()
  @Matches(/^\d{4}-\d{2}$/, { message: 'billingMonth phải có định dạng YYYY-MM' })
  billingMonth!: string;

  @ApiProperty({ type: [MeterReadingItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MeterReadingItemDto)
  readings!: MeterReadingItemDto[];
}
