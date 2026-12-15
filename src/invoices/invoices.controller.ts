import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import { InvoicesService } from './invoices.service.js';

@Controller()
@UseGuards(SessionGuard)
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Post('invoices/preview')
  @HttpCode(200)
  preview(@CurrentUser() userId: number, @Body() dto: CreateInvoiceDto) {
    return this.invoices.preview(userId, dto);
  }

  @Post('invoices')
  @HttpCode(201)
  create(@CurrentUser() userId: number, @Body() dto: CreateInvoiceDto) {
    return this.invoices.create(userId, dto);
  }

  @Get('invoices')
  list(@CurrentUser() userId: number) {
    return this.invoices.list(userId);
  }

  @Get('invoices/:id/pdf')
  async pdf(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StreamableFile> {
    const bytes = await this.invoices.pdf(userId, id);
    return new StreamableFile(Buffer.from(bytes), {
      type: 'application/pdf',
      disposition: 'inline',
    });
  }

  @Get('invoices/:id')
  findOne(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.invoices.findOne(userId, id);
  }

  @Post('invoices/:id/pay')
  @HttpCode(200)
  pay(@CurrentUser() userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.invoices.pay(userId, id);
  }
}
