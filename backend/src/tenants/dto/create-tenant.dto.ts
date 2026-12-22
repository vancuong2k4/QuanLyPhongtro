import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateTenantDto {
  @ApiProperty({ example: 'Nguyễn Văn An' })
  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @ApiProperty({ example: '0901234567' })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiPropertyOptional({ example: '079099001234' })
  @IsOptional()
  @IsString()
  idCardNumber?: string;

  @ApiPropertyOptional({ example: 'Đồng Nai' })
  @IsOptional()
  @IsString()
  hometown?: string;

  @ApiPropertyOptional({ example: '59C1-123.45' })
  @IsOptional()
  @IsString()
  licensePlate?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  tempResidenceStatus?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({
    default: true,
    description: 'Tự động tạo tài khoản đăng nhập Cổng Người Thuê',
  })
  @IsOptional()
  @IsBoolean()
  createAccount?: boolean;

  @ApiPropertyOptional({
    description: 'Mật khẩu khởi tạo nếu tạo tài khoản (mặc định Tenant@123)',
  })
  @IsOptional()
  @IsString()
  @MinLength(6)
  initialPassword?: string;
}
