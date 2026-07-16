import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { TicketPriority, TicketStatus } from '../../../common/enums';

export class CreateTicketDto {
  @ApiProperty({ example: 'เครื่องพิมพ์ใช้งานไม่ได้' })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ example: 'เครื่องพิมพ์ชั้น 3 ขึ้นสถานะ Offline พิมพ์งานไม่ออกทั้งแผนก' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ required: false, description: 'ให้ AI ช่วยจัดหมวดหมู่/ความสำคัญอัตโนมัติ', default: true })
  @IsOptional()
  autoClassify?: boolean;

  @ApiProperty({ required: false, description: 'อ้างอิงการสนทนา AI ที่ยกระดับมาเป็น Ticket' })
  @IsOptional()
  @IsString()
  conversationId?: string;
}

export class UpdateTicketDto {
  @ApiProperty({ required: false, enum: TicketStatus })
  @IsOptional()
  @IsEnum(TicketStatus)
  status?: TicketStatus;

  @ApiProperty({ required: false, enum: TicketPriority })
  @IsOptional()
  @IsEnum(TicketPriority)
  priority?: TicketPriority;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  assigneeId?: string;
}

export class AddCommentDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  body: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  isInternal?: boolean;
}

export class CsatDto {
  @ApiProperty({ minimum: 1, maximum: 5, description: 'คะแนนความพึงพอใจ 1-5' })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  comment?: string;
}

export class CheckDuplicatesDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;
}
