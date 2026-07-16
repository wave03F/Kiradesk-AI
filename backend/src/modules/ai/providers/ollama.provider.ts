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
        // qwen3 thinking mode is disabled to avoid expensive CoT on CPU.
        think: false,
        // keep the model resident in memory so subsequent requests skip the
        // expensive cold-load; big win for repeated chat turns on CPU.
        keep_alive: '30m',
        options: {
          temperature: options?.temperature ?? 0.3,
          num_predict: options?.maxTokens ?? 256,
          num_ctx: 2048,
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
