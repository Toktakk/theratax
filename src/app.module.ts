import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { BusinessModule } from './business/business.module.js';
import { DirectoryModule } from './directory/directory.module.ts';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [PrismaModule, AuthModule, BusinessModule, DirectoryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
