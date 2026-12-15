import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { TaxSummaryController } from './tax-summary.controller.js';
import { TaxSummaryService } from './tax-summary.service.js';

@Module({
  imports: [AuthModule],
  controllers: [TaxSummaryController],
  providers: [TaxSummaryService],
})
export class TaxSummaryModule {}
