import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../common/enums';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.AGENT)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('ticket-trend')
  ticketTrend(@Query('days') days?: string) {
    return this.analyticsService.ticketTrend(days ? parseInt(days, 10) : 14);
  }

  @Get('knowledge-usage')
  knowledgeUsage() {
    return this.analyticsService.knowledgeUsage();
  }

  @Get('resolution-by-category')
  resolutionByCategory() {
    return this.analyticsService.resolutionByCategory();
  }

  @Get('csat')
  csat() {
    return this.analyticsService.csatSummary();
  }
}
