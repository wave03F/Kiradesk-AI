import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AiProvider, ChatMessage, ChatOptions } from './providers/ai-provider.interface';
import { OpenAiProvider } from './providers/openai.provider';
import { OllamaProvider } from './providers/ollama.provider';
import { MockProvider } from './providers/mock.provider';
import {
  SYSTEM_SUPPORT,
  TICKET_CLASSIFY,
  SUMMARIZE,
  TRANSLATE,
  GENERATE_SOP,
  GENERATE_FAQ,
} from './prompt/prompts';

export interface TicketClassification {
  category: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  summary: string;
  suggestion: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private provider: AiProvider;

  constructor(private config: ConfigService) {
    this.provider = this.buildProvider();
    this.logger.log(`AI provider: ${this.provider.name}`);
  }

  get providerName() {
    return this.provider.name;
  }

  private buildProvider(): AiProvider {
    const ai = this.config.get('ai');
    const provider = ai.provider;

    try {
      switch (provider) {
        case 'openai':
          if (!ai.openai.apiKey) return new MockProvider(ai.embeddingDim);
          return new OpenAiProvider({
            name: 'openai',
            apiKey: ai.openai.apiKey,
            chatModel: ai.chatModel,
            embeddingModel: ai.embeddingModel,
          });
        case 'kira':
          if (!ai.kira.apiKey || !ai.kira.baseUrl) return new MockProvider(ai.embeddingDim);
          return new OpenAiProvider({
            name: 'kira',
            apiKey: ai.kira.apiKey,
            baseURL: ai.kira.baseUrl,
            chatModel: ai.chatModel,
            embeddingModel: ai.embeddingModel,
          });
        case 'ollama':
          return new OllamaProvider(
            ai.ollama.baseUrl,
            ai.ollama.chatModel,
            ai.ollama.embeddingModel,
          );
        default:
          return new MockProvider(ai.embeddingDim);
      }
    } catch (e) {
      this.logger.warn(`Failed to init provider "${provider}", falling back to mock`);
      return new MockProvider(ai.embeddingDim);
    }
  }

  // ---- low level ----
  chat(messages: ChatMessage[], options?: ChatOptions) {
    return this.provider.chat(messages, options);
  }

  embed(texts: string[]) {
    return this.provider.embed(texts);
  }

  // ---- high level features ----
  async ask(question: string): Promise<string> {
    return this.chat([
      { role: 'system', content: SYSTEM_SUPPORT },
      { role: 'user', content: question },
    ]);
  }

  async summarize(text: string): Promise<string> {
    return this.chat([
      { role: 'system', content: SUMMARIZE },
      { role: 'user', content: text },
    ]);
  }

  async translate(text: string, target = 'อังกฤษ'): Promise<string> {
    return this.chat([
      { role: 'system', content: TRANSLATE(target) },
      { role: 'user', content: text },
    ]);
  }

  async generateSop(text: string): Promise<string> {
    return this.chat([
      { role: 'system', content: GENERATE_SOP },
      { role: 'user', content: text },
    ]);
  }

  async generateFaq(text: string): Promise<string> {
    return this.chat([
      { role: 'system', content: GENERATE_FAQ },
      { role: 'user', content: text },
    ]);
  }

  async classifyTicket(description: string): Promise<TicketClassification> {
    const raw = await this.chat(
      [
        { role: 'system', content: TICKET_CLASSIFY },
        { role: 'user', content: description },
      ],
      { temperature: 0 },
    );
    return this.parseClassification(raw, description);
  }

  private parseClassification(raw: string, fallbackDesc: string): TicketClassification {
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      if (match) {
        const parsed = JSON.parse(match[0]);
        return {
          category: parsed.category || 'Other',
          priority: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'].includes(parsed.priority)
            ? parsed.priority
            : 'MEDIUM',
          summary: parsed.summary || fallbackDesc.slice(0, 120),
          suggestion: parsed.suggestion || '',
        };
      }
    } catch (e) {
      this.logger.warn('Failed to parse ticket classification, using heuristic');
    }
    // heuristic fallback
    return this.heuristicClassify(fallbackDesc);
  }

  private heuristicClassify(desc: string): TicketClassification {
    const d = desc.toLowerCase();
    let category = 'Other';
    if (/(printer|ปริ้น|พิมพ์|เครื่องพิมพ์)/.test(d)) category = 'Printer';
    else if (/(network|wifi|เน็ต|internet|อินเทอร์เน็ต|vpn)/.test(d)) category = 'Network';
    else if (/(password|login|เข้าระบบ|รหัสผ่าน|account)/.test(d)) category = 'Account';
    else if (/(email|outlook|เมล|อีเมล)/.test(d)) category = 'Email';
    else if (/(virus|security|hack|ไวรัส|ความปลอดภัย)/.test(d)) category = 'Security';
    else if (/(install|software|โปรแกรม|ติดตั้ง)/.test(d)) category = 'Software';
    else if (/(hardware|จอ|เมาส์|คีย์บอร์ด|เครื่อง)/.test(d)) category = 'Hardware';

    let priority: TicketClassification['priority'] = 'MEDIUM';
    if (/(ทั้งทีม|ทั้งบริษัท|ล่ม|ทำงานไม่ได้เลย|urgent|ด่วน)/.test(d)) priority = 'URGENT';
    else if (/(ช้า|บางครั้ง|เล็กน้อย|สอบถาม)/.test(d)) priority = 'LOW';

    return {
      category,
      priority,
      summary: desc.slice(0, 120),
      suggestion: 'ระบบจัดหมวดหมู่อัตโนมัติเบื้องต้น กรุณาตั้งค่า AI provider เพื่อความแม่นยำ',
    };
  }
}
