import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { BusinessModule } from './business/business.module.js';
import { DirectoryModule } from './directory/directory.module.ts';
import { ExpensesModule } from './expenses/expenses.module.js';
import { InvoicesModule } from './invoices/invoices.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { TaxSummaryModule } from './tax-engine/tax-summary.module.js';
import { TreatmentsModule } from './treatments/treatments.module.js';
import { UploadModule } from './upload/upload.module.js';
import { WorkDaysModule } from './work-days/work-days.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    BusinessModule,
    DirectoryModule,
    WorkDaysModule,
    TreatmentsModule,
    UploadModule,
    ExpensesModule,
    InvoicesModule,
    TaxSummaryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
