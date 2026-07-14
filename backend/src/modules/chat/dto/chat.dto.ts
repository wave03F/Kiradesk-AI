import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class SendMessageDto {
  @ApiProperty({ required: false, description: 'Existing conversation id. Omit to start a new one.' })
  @IsOptional()
  @IsString()
  conversationId?: string;

  @ApiProperty({ example: 'เครื่องพิมพ์ขึ้น Offline แก้ยังไง' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiProperty({ required: false, default: true, description: 'Use knowledge base (RAG)' })
  @IsOptional()
  @IsBoolean()
  useKnowledge?: boolean;
}
