import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateExpenseDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  propertyId!: string;

  @ApiProperty({ example: 'ELECTRIC_MAIN' })
  @IsString()
  @IsNotEmpty()
  category!: string;

  @ApiProperty({ example: 'Đóng tiền điện tổng EVN tháng 12' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: 6850000 })
  @IsInt()
  @Min(0)
  amount!: number;

  @ApiProperty({ example: '2026-12-20' })
  @IsDateString()
  expenseDate!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}
