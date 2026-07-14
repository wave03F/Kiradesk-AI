import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AiService } from './ai.service';
import { AskDto, TextDto, TranslateDto } from './dto/ai.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Get('provider')
  provider() {
    return { provider: this.ai.providerName };
  }

  @Post('ask')
  async ask(@Body() dto: AskDto) {
    return { answer: await this.ai.ask(dto.question) };
  }

  @Post('summarize')
  async summarize(@Body() dto: TextDto) {
    return { result: await this.ai.summarize(dto.text) };
  }

  @Post('translate')
  async translate(@Body() dto: TranslateDto) {
    return { result: await this.ai.translate(dto.text, dto.target) };
  }

  @Post('sop')
  async sop(@Body() dto: TextDto) {
    return { result: await this.ai.generateSop(dto.text) };
  }

  @Post('faq')
  async faq(@Body() dto: TextDto) {
    return { result: await this.ai.generateFaq(dto.text) };
  }

  @Post('classify')
  async classify(@Body() dto: TextDto) {
    return this.ai.classifyTicket(dto.text);
  }
}
