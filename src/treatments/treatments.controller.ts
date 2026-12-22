import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateTreatmentLogDto } from './dto/create-treatment-log.dto.js';
import { TaxYearQueryDto } from './dto/tax-year-query.dto.js';
import { UpdateTreatmentLogDto } from './dto/update-treatment-log.dto.js';
import { WorkDayDateParamDto } from './dto/work-day-date-param.dto.js';
import { WorkDayLogParamDto } from './dto/work-day-log-param.dto.js';
import { TreatmentsService } from './treatments.service.js';

@Controller()
@UseGuards(SessionGuard)
export class TreatmentsController {
  constructor(private readonly treatments: TreatmentsService) {}

  @Post('work-days/:date/logs')
  @HttpCode(201)
  create(
    @CurrentUser() userId: number,
    @Param() params: WorkDayDateParamDto,
    @Body() dto: CreateTreatmentLogDto,
  ) {
    return this.treatments.create(userId, params.date, dto);
  }

  @Patch('work-days/:date/logs/:id')
  @HttpCode(200)
  update(
    @CurrentUser() userId: number,
    @Param() params: WorkDayLogParamDto,
    @Body() dto: UpdateTreatmentLogDto,
  ) {
    return this.treatments.update(userId, params.date, params.id, dto);
  }

  @Get('work-days/:date/summary')
  summary(@CurrentUser() userId: number, @Param() params: WorkDayDateParamDto) {
    return this.treatments.summary(userId, params.date);
  }

  @Get('income')
  income(@CurrentUser() userId: number, @Query() query: TaxYearQueryDto) {
    return this.treatments.income(userId, query.taxYear);
  }
}
