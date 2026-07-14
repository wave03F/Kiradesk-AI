import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';

export interface RetrievedChunk {
  id: string;
  knowledgeId: string;
  content: string;
  title: string;
  category: string;
  similarity: number;
}

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);

  constructor(
    private prisma: PrismaService,
    private ai: AiService,
  ) {}

  private toVectorLiteral(vec: number[]): string {
    return `[${vec.join(',')}]`;
  }

  /** Split text into overlapping chunks by characters (simple, language-agnostic). */
  chunkText(text: string, size = 800, overlap = 120): string[] {
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return [];
    const chunks: string[] = [];
    let start = 0;
    while (start < clean.length) {
      const end = Math.min(start + size, clean.length);
      chunks.push(clean.slice(start, end));
      if (end === clean.length) break;
      start = end - overlap;
    }
    return chunks;
  }

  /** Chunk + embed + store for a knowledge document. Replaces existing chunks. */
  async indexKnowledge(knowledgeId: string, content: string): Promise<number> {
    await this.prisma.chunk.deleteMany({ where: { knowledgeId } });

    const pieces = this.chunkText(content);
    if (pieces.length === 0) return 0;

    const vectors = await this.ai.embed(pieces);

    for (let i = 0; i < pieces.length; i++) {
      const id = crypto.randomUUID();
      const literal = this.toVectorLiteral(vectors[i]);
      await this.prisma.$executeRawUnsafe(
        `INSERT INTO "Chunk" (id, "knowledgeId", content, "chunkIndex", "tokenCount", embedding, "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6::vector, now())`,
        id,
        knowledgeId,
        pieces[i],
        i,
        Math.ceil(pieces[i].length / 4),
        literal,
      );
    }
    this.logger.log(`Indexed ${pieces.length} chunks for knowledge ${knowledgeId}`);
    return pieces.length;
  }

  /** Vector similarity search over knowledge chunks. */
  async search(query: string, limit = 5): Promise<RetrievedChunk[]> {
    const [vector] = await this.ai.embed([query]);
    const literal = this.toVectorLiteral(vector);

    const rows = await this.prisma.$queryRawUnsafe<RetrievedChunk[]>(
      `SELECT c.id,
              c."knowledgeId" as "knowledgeId",
              c.content,
              k.title,
              k.category,
              1 - (c.embedding <=> $1::vector) as similarity
       FROM "Chunk" c
       JOIN "Knowledge" k ON k.id = c."knowledgeId"
       WHERE c.embedding IS NOT NULL AND k."isPublished" = true
       ORDER BY c.embedding <=> $1::vector
       LIMIT $2`,
      literal,
      limit,
    );
    return rows;
  }
}
