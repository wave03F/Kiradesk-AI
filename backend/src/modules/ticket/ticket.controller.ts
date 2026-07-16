import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { TicketService } from './ticket.service';
import {
  AddCommentDto,
  CheckDuplicatesDto,
  CreateTicketDto,
  CsatDto,
  UpdateTicketDto,
} from './dto/ticket.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../../common/decorators/current-user.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('ticket')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tickets')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Post()
  create(@Body() dto: CreateTicketDto, @CurrentUser() user: AuthUser) {
    return this.ticketService.create(dto, user.id);
  }

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @Query('status') status?: string,
    @Query('priority') priority?: string,
    @Query('category') category?: string,
    @Query('mine') mine?: string,
  ) {
    return this.ticketService.list(user, { status, priority, category, mine });
  }

  @Post('check-duplicates')
  checkDuplicates(@Body() dto: CheckDuplicatesDto) {
    return this.ticketService.checkDuplicates(`${dto.title}\n${dto.description ?? ''}`);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.ticketService.get(id);
  }

  @Get(':id/similar')
  similar(@Param('id') id: string) {
    return this.ticketService.similar(id);
  }

  @Get(':id/ai-suggest')
  aiSuggest(@Param('id') id: string) {
    return this.ticketService.aiSuggest(id);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.AGENT)
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto, @CurrentUser() user: AuthUser) {
    return this.ticketService.update(id, dto, user.id);
  }

  @Post(':id/comments')
  addComment(@Param('id') id: string, @Body() dto: AddCommentDto, @CurrentUser() user: AuthUser) {
    return this.ticketService.addComment(id, dto, user.id);
  }

  @Post(':id/csat')
  submitCsat(@Param('id') id: string, @Body() dto: CsatDto, @CurrentUser() user: AuthUser) {
    return this.ticketService.submitCsat(id, dto, user.id);
  }
}
