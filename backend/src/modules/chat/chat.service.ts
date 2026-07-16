import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import { KnowledgeService } from '../knowledge/knowledge.service';
import { TicketService } from '../ticket/ticket.service';
import { ragPrompt, SYSTEM_SUPPORT } from '../ai/prompt/prompts';
import { ChatMessage } from '../ai/providers/ai-provider.interface';
import { SendMessageDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(
    private prisma: PrismaService,
    private ai: AiService,
    private knowledge: KnowledgeService,
    private tickets: TicketService,
  ) {}

  /**
   * Escalate an AI conversation into a support ticket. Uses the conversation
   * transcript to build the ticket body and an AI-generated summary as title.
   */
  async escalateToTicket(userId: string, conversationId: string) {
    const convo = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!convo) throw new NotFoundException('Conversation not found');
    if (convo.userId !== userId) throw new ForbiddenException();
    if (convo.messages.length === 0) {
      throw new BadRequestException('การสนทนายังไม่มีข้อความ');
    }

    const transcript = convo.messages
      .map((m) => `${m.role === 'USER' ? 'ผู้ใช้' : 'ผู้ช่วย AI'}: ${m.content}`)
      .join('\n');

    // First user message makes a good default title.
    const firstUserMsg =
      convo.messages.find((m) => m.role === 'USER')?.content ?? convo.title;
    const title = firstUserMsg.slice(0, 120);

    const description =
      `ยกระดับจากการสนทนากับผู้ช่วย AI\n\n----- บทสนทนา -----\n${transcript}`.slice(0, 4000);

    return this.tickets.create(
      { title, description, autoClassify: true, conversationId },
      userId,
    );
  }

  listConversations(userId: string) {
    return this.prisma.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, createdAt: true, updatedAt: true },
    });
  }

  async getConversation(userId: string, id: string) {
    const convo = await this.prisma.conversation.findUnique({
      where: { id },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!convo) throw new NotFoundException('Conversation not found');
    if (convo.userId !== userId) throw new ForbiddenException();
    return convo;
  }

  async deleteConversation(userId: string, id: string) {
    const convo = await this.prisma.conversation.findUnique({ where: { id } });
    if (!convo || convo.userId !== userId) throw new NotFoundException();
    await this.prisma.conversation.delete({ where: { id } });
    return { deleted: true };
  }

  async sendMessage(userId: string, dto: SendMessageDto) {
    const useKnowledge = dto.useKnowledge !== false;

    // 1. resolve or create conversation
    let conversationId = dto.conversationId;
    if (!conversationId) {
      const convo = await this.prisma.conversation.create({
        data: { userId, title: dto.message.slice(0, 60) },
      });
      conversationId = convo.id;
    }

    // 2. store user message
    await this.prisma.message.create({
      data: { conversationId, role: 'USER', content: dto.message },
    });

    // 3. RAG retrieval (limit to 2 sources for faster prompt processing)
    let sources: any[] = [];
    let systemPrompt = SYSTEM_SUPPORT;
    if (useKnowledge) {
      const chunks = await this.knowledge.retrieve(dto.message, 2);
      sources = chunks
        .filter((c) => c.similarity > 0.3)
        .map((c) => ({
          knowledgeId: c.knowledgeId,
          title: c.title,
          category: c.category,
          snippet: c.content.slice(0, 180),
          similarity: Number(c.similarity.toFixed(3)),
        }));
      const contextText = sources
        .map((s, i) => `[${i + 1}] (${s.title}) ${s.snippet}`)
        .join('\n');
      systemPrompt = ragPrompt(contextText);
    }

    // 4. build history (last 6 messages to reduce context size)
    const history = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'desc' },
      take: 6,
    });
    history.reverse();
    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((m) => ({
        role: m.role.toLowerCase() as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    // 5. get answer
    const answer = await this.ai.chat(messages);

    // 6. store assistant message
    const assistantMsg = await this.prisma.message.create({
      data: {
        conversationId,
        role: 'ASSISTANT',
        content: answer,
        sources: sources.length ? sources : undefined,
      },
    });
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    return {
      conversationId,
      message: { id: assistantMsg.id, role: 'ASSISTANT', content: answer, sources },
    };
  }
}
