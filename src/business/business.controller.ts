import { Body, Controller, HttpCode, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { BusinessService } from './business.service.js';
import { UpdateBusinessDto } from './dto/update-business.dto.js';

@Controller()
export class BusinessController {
  constructor(private readonly business: BusinessService) {}

  @Patch('users/me/business')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  update(@CurrentUser() userId: number, @Body() dto: UpdateBusinessDto) {
    return this.business.update(userId, dto);
  }
}
