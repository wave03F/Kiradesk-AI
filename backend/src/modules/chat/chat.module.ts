import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { TicketModule } from '../ticket/ticket.module';

@Module({
  imports: [KnowledgeModule, TicketModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
