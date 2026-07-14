import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { EmbeddingsService } from '../embeddings/embeddings.service';
import { UploadService } from '../upload/upload.service';
import { CreateKnowledgeDto, UpdateKnowledgeDto } from './dto/knowledge.dto';

// pdf-parse is CommonJS
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse');

@Injectable()
export class KnowledgeService {
  private readonly logger = new Logger(KnowledgeService.name);

  constructor(
    private prisma: PrismaService,
    private embeddings: EmbeddingsService,
    private upload: UploadService,
  ) {}

  async list(params: { search?: string; category?: string }) {
    const { search, category } = params;
    return this.prisma.knowledge.findMany({
      where: {
        AND: [
          category ? { category } : {},
          search
            ? {
                OR: [
                  { title: { contains: search, mode: 'insensitive' } },
                  { content: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {},
        ],
      },
      orderBy: { updatedAt: 'desc' },
      include: { author: { select: { id: true, name: true } }, _count: { select: { chunks: true } } },
    });
  }

  async categories() {
    const grouped = await this.prisma.knowledge.groupBy({
      by: ['category'],
      _count: { category: true },
    });
    return grouped.map((g) => ({ category: g.category, count: g._count.category }));
  }

  async get(id: string) {
    const kn = await this.prisma.knowledge.findUnique({
      where: { id },
      include: { author: { select: { id: true, name: true } } },
    });
    if (!kn) throw new NotFoundException('Knowledge not found');
    return kn;
  }

  async create(dto: CreateKnowledgeDto, authorId?: string) {
    const kn = await this.prisma.knowledge.create({
      data: {
        title: dto.title,
        content: dto.content,
        category: dto.category || 'General',
        tags: dto.tags || [],
        authorId,
      },
    });
    await this.embeddings.indexKnowledge(kn.id, kn.content);
    return kn;
  }

  async update(id: string, dto: UpdateKnowledgeDto) {
    const kn = await this.prisma.knowledge.update({ where: { id }, data: dto });
    if (dto.content !== undefined) {
      await this.embeddings.indexKnowledge(kn.id, kn.content);
    }
    return kn;
  }

  async remove(id: string) {
    await this.prisma.knowledge.delete({ where: { id } });
    return { deleted: true };
  }

  async createFromPdf(file: Express.Multer.File, meta: { title?: string; category?: string }, authorId?: string) {
    const parsed = await pdfParse(file.buffer);
    const text = (parsed.text || '').trim();
    const stored = await this.upload.save(file);

    const kn = await this.prisma.knowledge.create({
      data: {
        title: meta.title || file.originalname.replace(/\.pdf$/i, ''),
        content: text,
        category: meta.category || 'General',
        sourceType: 'pdf',
        fileKey: stored.fileKey,
        authorId,
      },
    });
    const chunks = await this.embeddings.indexKnowledge(kn.id, text);
    return { ...kn, chunks };
  }

  /** RAG retrieval used by the chat module. */
  async retrieve(query: string, limit = 5) {
    return this.embeddings.search(query, limit);
  }
}
