import {
  Body,
  Controller,
  Get,
  HttpCode,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { GetWorkDayQueryDto } from './dto/get-work-day-query.dto.js';
import { PutWorkDayDto } from './dto/put-work-day.dto.js';
import { WorkDaysService } from './work-days.service.js';

@Controller()
@UseGuards(SessionGuard)
export class WorkDaysController {
  constructor(private readonly workDays: WorkDaysService) {}

  @Put('work-days')
  @HttpCode(200)
  save(@CurrentUser() userId: number, @Body() dto: PutWorkDayDto) {
    return this.workDays.save(userId, dto);
  }

  @Get('work-days')
  find(@CurrentUser() userId: number, @Query() query: GetWorkDayQueryDto) {
    return this.workDays.findByDate(userId, query.date);
  }
}
