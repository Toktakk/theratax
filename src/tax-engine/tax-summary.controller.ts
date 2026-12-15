import {
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { TaxSetAsideDto } from './dto/tax-set-aside.dto.js';
import { TaxYearQueryDto } from './dto/tax-year-query.dto.js';
import { TaxSummaryService } from './tax-summary.service.js';

@Controller()
@UseGuards(SessionGuard)
export class TaxSummaryController {
  constructor(private readonly taxSummary: TaxSummaryService) {}

  @Get('tax/summary')
  summary(@CurrentUser() userId: number, @Query() query: TaxYearQueryDto) {
    return this.taxSummary.summary(userId, query.taxYear);
  }

  @Patch('users/me/tax-set-aside')
  @HttpCode(200)
  setAside(@CurrentUser() userId: number, @Body() dto: TaxSetAsideDto) {
    return this.taxSummary.setAside(userId, dto.taxSetAsidePence);
  }

  @Get('dashboard')
  dashboard(@CurrentUser() userId: number) {
    return this.taxSummary.dashboard(userId);
  }
}
