import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { WorkDaysController } from './work-days.controller.js';
import { WorkDaysService } from './work-days.service.js';

@Module({
  imports: [AuthModule],
  controllers: [WorkDaysController],
  providers: [WorkDaysService],
})
export class WorkDaysModule {}
