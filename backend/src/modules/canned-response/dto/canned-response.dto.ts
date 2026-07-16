import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateCannedResponseDto {
  @ApiProperty({ example: 'รีเซ็ตรหัสผ่าน' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'สวัสดีครับ กรุณาลองรีเซ็ตรหัสผ่านที่ ...' })
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiProperty({ required: false, default: 'General' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ required: false, description: 'คีย์ลัด เช่น /reset' })
  @IsOptional()
  @IsString()
  shortcut?: string;
}

export class UpdateCannedResponseDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  body?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  shortcut?: string;
}
