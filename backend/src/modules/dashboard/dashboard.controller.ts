import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  overview() {
    return this.dashboardService.overview();
  }

  @Get('top-categories')
  topCategories() {
    return this.dashboardService.topCategories();
  }

  @Get('top-problems')
  topProblems() {
    return this.dashboardService.topProblems();
  }

  @Get('status-breakdown')
  statusBreakdown() {
    return this.dashboardService.statusBreakdown();
  }
}
