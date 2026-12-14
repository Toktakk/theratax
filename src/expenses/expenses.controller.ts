import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { TaxYearQueryDto } from './dto/tax-year-query.dto.js';
import { ExpensesService } from './expenses.service.js';

@Controller()
@UseGuards(SessionGuard)
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Post('expenses')
  @HttpCode(201)
  create(@CurrentUser() userId: number, @Body() dto: CreateExpenseDto) {
    return this.expenses.create(userId, dto);
  }

  @Get('expenses')
  list(@CurrentUser() userId: number, @Query() query: TaxYearQueryDto) {
    return this.expenses.list(userId, query.taxYear);
  }

  @Get('expenses/:id')
  findOne(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.expenses.findOne(userId, id);
  }
}
