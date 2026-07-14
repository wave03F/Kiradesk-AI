import OpenAI from 'openai';
import { Logger } from '@nestjs/common';
import { AiProvider, ChatMessage, ChatOptions } from './ai-provider.interface';

/**
 * OpenAI provider. Also used as the base for any OpenAI-compatible
 * endpoint (Kira) by passing a custom baseURL.
 */
export class OpenAiProvider implements AiProvider {
  readonly name: string;
  private client: OpenAI;
  private chatModel: string;
  private embeddingModel: string;
  private logger = new Logger(OpenAiProvider.name);

  constructor(opts: {
    name?: string;
    apiKey: string;
    baseURL?: string;
    chatModel: string;
    embeddingModel: string;
  }) {
    this.name = opts.name || 'openai';
    this.chatModel = opts.chatModel;
    this.embeddingModel = opts.embeddingModel;
    this.client = new OpenAI({
      apiKey: opts.apiKey || 'not-set',
      baseURL: opts.baseURL || undefined,
    });
  }

  async chat(messages: ChatMessage[], options?: ChatOptions): Promise<string> {
    const res = await this.client.chat.completions.create({
      model: options?.model || this.chatModel,
      messages,
      temperature: options?.temperature ?? 0.3,
      max_tokens: options?.maxTokens,
    });
    return res.choices[0]?.message?.content?.trim() || '';
  }

  async embed(texts: string[]): Promise<number[][]> {
    const res = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: texts,
    });
    return res.data.map((d) => d.embedding as number[]);
  }
}
