import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TicketPriority } from '@prisma/client';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateTicketDto {
  @ApiPropertyOptional({ description: 'Bỏ trống nếu người thuê gửi từ phòng đang ở' })
  @IsOptional()
  @IsString()
  roomId?: string;

  @ApiProperty({ example: 'Bóng đèn nhà vệ sinh bị chập' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({ example: 'Đèn nhấp nháy từ tối qua, nhờ thợ kiểm tra giúp.' })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiPropertyOptional({ enum: TicketPriority, default: TicketPriority.MEDIUM })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  imageUrls?: string[];
}
