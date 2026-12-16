import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { UploadService } from '../upload/upload.service.js';
import { CreateExpenseDto } from './dto/create-expense.dto.js';
import { UpdateExpenseCategoryDto } from './dto/update-expense-category.dto.js';
import { TaxYearQueryDto } from './dto/tax-year-query.dto.js';
import { ExpensesService } from './expenses.service.js';

@Controller()
@UseGuards(SessionGuard)
export class ExpensesController {
  constructor(
    private readonly expenses: ExpensesService,
    private readonly uploads: UploadService,
  ) {}

  @Post('expenses')
  @HttpCode(201)
  create(@CurrentUser() userId: number, @Body() dto: CreateExpenseDto) {
    return this.expenses.create(userId, dto);
  }

  @Get('expenses')
  list(@CurrentUser() userId: number, @Query() query: TaxYearQueryDto) {
    return this.expenses.list(userId, query.taxYear);
  }

  @Patch('expenses/:id')
  updateCategory(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateExpenseCategoryDto,
  ) {
    return this.expenses.updateCategory(userId, id, dto.category);
  }

  @Get('expenses/:id')
  findOne(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.expenses.findOne(userId, id);
  }

  @Post('expenses/:id/receipt')
  @HttpCode(201)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
    }),
  )
  saveReceipt(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: { buffer: Buffer } | undefined,
  ) {
    return this.uploads.saveReceipt(userId, id, file);
  }

  @Get('expenses/:id/receipt')
  receiptLink(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.uploads.receiptLink(userId, id);
  }
}
