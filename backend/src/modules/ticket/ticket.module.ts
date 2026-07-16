import { Module } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { TicketSlaService } from './ticket-sla.service';
import { TicketController } from './ticket.controller';

@Module({
  controllers: [TicketController],
  providers: [TicketService, TicketSlaService],
  exports: [TicketService],
})
export class TicketModule {}
