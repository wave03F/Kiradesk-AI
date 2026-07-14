import { AiProvider, ChatMessage, ChatOptions } from './ai-provider.interface';

/**
 * Deterministic offline provider. Used when no API key/provider is configured
 * so the platform stays fully functional for local development and demos.
 */
export class MockProvider implements AiProvider {
  readonly name = 'mock';

  constructor(private embeddingDim = 1536) {}

  async chat(messages: ChatMessage[], _options?: ChatOptions): Promise<string> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    const q = lastUser?.content?.slice(0, 400) || '';
    const hasContext = messages.some((m) => m.role === 'system' && m.content.includes('CONTEXT'));
    return (
      `【โหมดสาธิต - ยังไม่ได้ตั้งค่า AI provider】\n\n` +
      `จากคำถาม: "${q}"\n\n` +
      (hasContext
        ? `ผมพบข้อมูลที่เกี่ยวข้องในฐานความรู้และได้สรุปแนวทางเบื้องต้นให้ ` +
          `กรุณาตั้งค่า OPENAI_API_KEY หรือเลือก provider อื่นใน .env เพื่อรับคำตอบจริงจาก AI`
        : `กรุณาตั้งค่า AI provider (OPENAI_API_KEY / Kira / Ollama) ใน .env เพื่อเริ่มใช้งานจริง`)
    );
  }

  async embed(texts: string[]): Promise<number[][]> {
    // Simple hashing-based pseudo-embedding so similarity search still runs.
    return texts.map((text) => {
      const vec = new Array(this.embeddingDim).fill(0);
      for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        vec[code % this.embeddingDim] += 1;
      }
      const norm = Math.sqrt(vec.reduce((s, v) => s + v * v, 0)) || 1;
      return vec.map((v) => v / norm);
    });
  }
}
