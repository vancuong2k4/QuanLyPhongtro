import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty({ example: 'Khu trọ Bầu Trời - Bình Thạnh' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'KHU-C' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: '123 Đường D2, Bình Thạnh, TP.HCM' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  totalFloors?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(28)
  billingDay?: number;

  @ApiPropertyOptional({ default: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  dueDays?: number;

  @ApiPropertyOptional({ example: '970436' })
  @IsOptional()
  @IsString()
  bankBin?: string;

  @ApiPropertyOptional({ example: '0123456789' })
  @IsOptional()
  @IsString()
  bankAccountNo?: string;

  @ApiPropertyOptional({ example: 'TRAN VAN CUONG' })
  @IsOptional()
  @IsString()
  bankAccountName?: string;
}
