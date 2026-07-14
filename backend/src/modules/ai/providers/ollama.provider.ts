import { Logger } from '@nestjs/common';
import { AiProvider, ChatMessage, ChatOptions } from './ai-provider.interface';

/**
 * Ollama provider - local LLM runtime. Uses the native /api endpoints.
 */
export class OllamaProvider implements AiProvider {
  readonly name = 'ollama';
  private logger = new Logger(OllamaProvider.name);

  constructor(
    private baseUrl: string,
    private chatModel: string,
    private embeddingModel: string,
  ) {}

  async chat(messages: ChatMessage[], options?: ChatOptions): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: options?.model || this.chatModel,
        messages,
        stream: false,
        // qwen3 can spend a long time in its reasoning phase on local CPU.
        // Support answers do not need hidden chain-of-thought output.
        think: false,
        options: {
          temperature: options?.temperature ?? 0.3,
          num_predict: options?.maxTokens ?? 384,
        },
      }),
    });
    if (!res.ok) throw new Error(`Ollama chat failed: ${res.status}`);
    const data = await res.json();
    return (data.message?.content || '').trim();
  }

  async embed(texts: string[]): Promise<number[][]> {
    const out: number[][] = [];
    for (const text of texts) {
      const res = await fetch(`${this.baseUrl}/api/embeddings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.embeddingModel, prompt: text }),
      });
      if (!res.ok) throw new Error(`Ollama embed failed: ${res.status}`);
      const data = await res.json();
      out.push(data.embedding as number[]);
    }
    return out;
  }
}
