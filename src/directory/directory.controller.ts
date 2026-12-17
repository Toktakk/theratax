import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { SessionGuard } from '../auth/session.guard.js';
import { DirectoryService } from './directory.service.ts';
import {
  AdditionalFeeDto,
  UpdateAdditionalFeeDto,
} from './dto/additional-fee.dto.ts';
import { GuaranteeDto } from './dto/guarantee.dto.ts';
import { NameDto } from './dto/name.dto.ts';
import {
  TreatmentTypeDto,
  UpdateTreatmentTypeDto,
} from './dto/treatment-type.dto.ts';
import { WorkplaceDto } from './dto/workplace.dto.ts';

@Controller()
@UseGuards(SessionGuard)
export class DirectoryController {
  constructor(private readonly directory: DirectoryService) {}

  @Get('directory')
  list(@CurrentUser() userId: number) {
    return this.directory.directory(userId);
  }

  @Post('workplaces')
  @HttpCode(201)
  createWorkplace(@CurrentUser() userId: number, @Body() dto: WorkplaceDto) {
    return this.directory.createWorkplace(userId, dto);
  }

  @Get('workplaces')
  workplaces(@CurrentUser() userId: number) {
    return this.directory.listWorkplaces(userId);
  }

  @Patch('workplaces/:id')
  @HttpCode(200)
  updateWorkplace(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: WorkplaceDto,
  ) {
    return this.directory.updateWorkplace(userId, id, dto);
  }

  @Delete('workplaces/:id')
  @HttpCode(204)
  deleteWorkplace(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.directory.deleteWorkplace(userId, id);
  }

  @Post('clients')
  @HttpCode(201)
  createClient(@CurrentUser() userId: number, @Body() dto: NameDto) {
    return this.directory.createClient(userId, dto);
  }

  @Get('clients')
  clients(@CurrentUser() userId: number) {
    return this.directory.listClients(userId);
  }

  @Patch('clients/:id')
  @HttpCode(200)
  updateClient(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: NameDto,
  ) {
    return this.directory.updateClient(userId, id, dto);
  }

  @Delete('clients/:id')
  @HttpCode(204)
  deleteClient(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.directory.deleteClient(userId, id);
  }

  @Post('treatment-types')
  @HttpCode(201)
  createTreatmentType(
    @CurrentUser() userId: number,
    @Body() dto: TreatmentTypeDto,
  ) {
    return this.directory.createTreatmentType(userId, dto);
  }

  @Get('treatment-types')
  treatmentTypes(@CurrentUser() userId: number) {
    return this.directory.listTreatmentTypes(userId);
  }

  @Patch('treatment-types/:id')
  @HttpCode(200)
  updateTreatmentType(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTreatmentTypeDto,
  ) {
    return this.directory.updateTreatmentType(userId, id, dto);
  }

  @Delete('treatment-types/:id')
  @HttpCode(204)
  deleteTreatmentType(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.directory.deleteTreatmentType(userId, id);
  }

  @Post('additional-fees')
  @HttpCode(201)
  createAdditionalFee(
    @CurrentUser() userId: number,
    @Body() dto: AdditionalFeeDto,
  ) {
    return this.directory.createAdditionalFee(userId, dto);
  }

  @Get('additional-fees')
  additionalFees(@CurrentUser() userId: number) {
    return this.directory.listAdditionalFees(userId);
  }

  @Patch('additional-fees/:id')
  @HttpCode(200)
  updateAdditionalFee(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAdditionalFeeDto,
  ) {
    return this.directory.updateAdditionalFee(userId, id, dto);
  }

  @Delete('additional-fees/:id')
  @HttpCode(204)
  deleteAdditionalFee(
    @CurrentUser() userId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.directory.deleteAdditionalFee(userId, id);
  }

  @Get('pay-rules')
  payRules(@CurrentUser() userId: number) {
    return this.directory.payRules(userId);
  }

  @Patch('pay-rules')
  @HttpCode(200)
  updatePayRules(@CurrentUser() userId: number, @Body() dto: GuaranteeDto) {
    return this.directory.updatePayRules(userId, dto);
  }
}
