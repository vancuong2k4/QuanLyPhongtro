import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceCalcType } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpsertServiceDto {
  @ApiProperty({ example: 'ELECT' })
  @IsString()
  @IsNotEmpty()
  code!: string;

  @ApiProperty({ example: 'Tiền điện' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({ example: 'kWh' })
  @IsString()
  @IsNotEmpty()
  unit!: string;

  @ApiProperty({ enum: ServiceCalcType, example: ServiceCalcType.METER })
  @IsEnum(ServiceCalcType)
  calcType!: ServiceCalcType;

  @ApiProperty({ example: 3500 })
  @IsInt()
  @Min(0)
  unitPrice!: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
