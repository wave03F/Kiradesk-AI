import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class AskDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  question: string;
}

export class TextDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  text: string;
}

export class TranslateDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  text: string;

  @ApiProperty({ required: false, example: 'อังกฤษ' })
  @IsOptional()
  @IsString()
  target?: string;
}
