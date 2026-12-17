import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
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

type NamedRow = { id: number; name: string };

type DirectoryKind = 'workplace' | 'client' | 'treatmentType' | 'additionalFee';

type PayRules = {
  weekdayGuaranteePence: number;
  weekendGuaranteePence: number;
};

function trimmedName(name: string): string {
  const text = name.trim();
  if (text.length === 0) {
    throw new BadRequestException('Name is required');
  }
  return text;
}

function sameName(left: string, right: string): boolean {
  return left.trim().toLowerCase() === right.trim().toLowerCase();
}

function optionalLine(value: string | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const text = value.trim();
  return text.length === 0 ? null : text;
}

function workplaceAddress(dto: WorkplaceDto): {
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  postcode?: string | null;
} {
  const data: {
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    postcode?: string | null;
  } = {};
  const addressLine1 = optionalLine(dto.addressLine1);
  const addressLine2 = optionalLine(dto.addressLine2);
  const city = optionalLine(dto.city);
  const postcode = optionalLine(dto.postcode);
  if (addressLine1 !== undefined) data.addressLine1 = addressLine1;
  if (addressLine2 !== undefined) data.addressLine2 = addressLine2;
  if (city !== undefined) data.city = city;
  if (postcode !== undefined) data.postcode = postcode;
  return data;
}

const workplaceSelect = {
  id: true,
  name: true,
  addressLine1: true,
  addressLine2: true,
  city: true,
  postcode: true,
} as const;

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

@Injectable()
export class DirectoryService {
  constructor(private readonly prisma: PrismaService) {}

  async directory(userId: number) {
    const [workplaces, clients, treatmentTypes, additionalFees, payRules] =
      await Promise.all([
        this.listWorkplaces(userId),
        this.listClients(userId),
        this.listTreatmentTypes(userId),
        this.listAdditionalFees(userId),
        this.payRules(userId),
      ]);
    return { workplaces, clients, treatmentTypes, additionalFees, payRules };
  }

  async createWorkplace(userId: number, dto: WorkplaceDto) {
    const name = await this.reserveName('workplace', userId, dto.name);
    try {
      return await this.prisma.workplace.create({
        data: { name, userId, ...workplaceAddress(dto) },
        select: workplaceSelect,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  listWorkplaces(userId: number) {
    return this.prisma.workplace.findMany({
      where: { userId },
      select: workplaceSelect,
      orderBy: { id: 'asc' },
    });
  }

  async updateWorkplace(userId: number, id: number, dto: WorkplaceDto) {
    await this.owned(userId, id, 'workplace');
    const name = await this.reserveName('workplace', userId, dto.name, id);
    try {
      return await this.prisma.workplace.update({
        where: { id },
        data: { name, ...workplaceAddress(dto) },
        select: workplaceSelect,
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  async deleteWorkplace(userId: number, id: number): Promise<void> {
    await this.owned(userId, id, 'workplace');
    await this.assertUnused('workplace', id);
    await this.prisma.workplace.delete({ where: { id } });
  }

  async createClient(userId: number, dto: NameDto) {
    const name = await this.reserveName('client', userId, dto.name);
    try {
      return await this.prisma.client.create({
        data: { name, userId },
        select: { id: true, name: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  listClients(userId: number) {
    return this.prisma.client.findMany({
      where: { userId, automatic: false },
      select: { id: true, name: true },
      orderBy: { id: 'asc' },
    });
  }

  async updateClient(userId: number, id: number, dto: NameDto) {
    await this.owned(userId, id, 'client');
    const name = await this.reserveName('client', userId, dto.name, id);
    try {
      return await this.prisma.client.update({
        where: { id },
        data: { name },
        select: { id: true, name: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  async deleteClient(userId: number, id: number): Promise<void> {
    await this.owned(userId, id, 'client');
    await this.assertUnused('client', id);
    await this.prisma.client.delete({ where: { id } });
  }

  async createTreatmentType(userId: number, dto: TreatmentTypeDto) {
    const name = await this.reserveName('treatmentType', userId, dto.name);
    try {
      return await this.prisma.treatmentType.create({
        data: { name, hourlyRatePence: dto.hourlyRatePence, userId },
        select: { id: true, name: true, hourlyRatePence: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  listTreatmentTypes(userId: number) {
    return this.prisma.treatmentType.findMany({
      where: { userId },
      select: { id: true, name: true, hourlyRatePence: true },
      orderBy: { id: 'asc' },
    });
  }

  async updateTreatmentType(
    userId: number,
    id: number,
    dto: UpdateTreatmentTypeDto,
  ) {
    await this.owned(userId, id, 'treatmentType');
    const data: { name?: string; hourlyRatePence?: number } = {};
    if (dto.name !== undefined) {
      data.name = await this.reserveName('treatmentType', userId, dto.name, id);
    }
    if (dto.hourlyRatePence !== undefined) {
      data.hourlyRatePence = dto.hourlyRatePence;
    }
    try {
      return await this.prisma.treatmentType.update({
        where: { id },
        data,
        select: { id: true, name: true, hourlyRatePence: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  async deleteTreatmentType(userId: number, id: number): Promise<void> {
    await this.owned(userId, id, 'treatmentType');
    await this.assertUnused('treatmentType', id);
    await this.prisma.treatmentType.delete({ where: { id } });
  }

  async createAdditionalFee(userId: number, dto: AdditionalFeeDto) {
    const name = await this.reserveName('additionalFee', userId, dto.name);
    try {
      return await this.prisma.additionalFee.create({
        data: { name, amountPence: dto.amountPence, userId },
        select: { id: true, name: true, amountPence: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  listAdditionalFees(userId: number) {
    return this.prisma.additionalFee.findMany({
      where: { userId },
      select: { id: true, name: true, amountPence: true },
      orderBy: { id: 'asc' },
    });
  }

  async updateAdditionalFee(
    userId: number,
    id: number,
    dto: UpdateAdditionalFeeDto,
  ) {
    await this.owned(userId, id, 'additionalFee');
    const data: { name?: string; amountPence?: number } = {};
    if (dto.name !== undefined) {
      data.name = await this.reserveName('additionalFee', userId, dto.name, id);
    }
    if (dto.amountPence !== undefined) {
      data.amountPence = dto.amountPence;
    }
    try {
      return await this.prisma.additionalFee.update({
        where: { id },
        data,
        select: { id: true, name: true, amountPence: true },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('Name is already saved');
      }
      throw error;
    }
  }

  async deleteAdditionalFee(userId: number, id: number): Promise<void> {
    await this.owned(userId, id, 'additionalFee');
    await this.assertUnused('additionalFee', id);
    await this.prisma.additionalFee.delete({ where: { id } });
  }

  async payRules(userId: number): Promise<PayRules> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        weekdayGuaranteePence: true,
        weekendGuaranteePence: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }
    return user;
  }

  async updatePayRules(userId: number, dto: GuaranteeDto): Promise<PayRules> {
    const data: {
      weekdayGuaranteePence?: number;
      weekendGuaranteePence?: number;
    } = {};
    if (dto.weekdayGuaranteePence !== undefined) {
      data.weekdayGuaranteePence = dto.weekdayGuaranteePence;
    }
    if (dto.weekendGuaranteePence !== undefined) {
      data.weekendGuaranteePence = dto.weekendGuaranteePence;
    }
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        weekdayGuaranteePence: true,
        weekendGuaranteePence: true,
      },
    });
  }

  private async reserveName(
    kind: DirectoryKind,
    userId: number,
    name: string,
    exceptId?: number,
  ): Promise<string> {
    const text = trimmedName(name);
    const rows = await this.namesFor(kind, userId);
    const taken = rows.some(
      (row) => row.id !== exceptId && sameName(row.name, text),
    );
    if (taken) {
      throw new ConflictException('Name is already saved');
    }
    return text;
  }

  private namesFor(kind: DirectoryKind, userId: number): Promise<NamedRow[]> {
    const where = { userId };
    const select = { id: true, name: true };
    const orderBy = { id: 'asc' as const };
    switch (kind) {
      case 'workplace':
        return this.prisma.workplace.findMany({ where, select, orderBy });
      case 'client':
        return this.prisma.client.findMany({ where, select, orderBy });
      case 'treatmentType':
        return this.prisma.treatmentType.findMany({ where, select, orderBy });
      case 'additionalFee':
        return this.prisma.additionalFee.findMany({ where, select, orderBy });
    }
  }

  private async owned(
    userId: number,
    id: number,
    kind: DirectoryKind,
  ): Promise<void> {
    const where = { id, userId };
    const select = { id: true };
    let row: { id: number } | null;
    switch (kind) {
      case 'workplace':
        row = await this.prisma.workplace.findFirst({ where, select });
        break;
      case 'client':
        row = await this.prisma.client.findFirst({
          where: { ...where, automatic: false },
          select,
        });
        break;
      case 'treatmentType':
        row = await this.prisma.treatmentType.findFirst({ where, select });
        break;
      case 'additionalFee':
        row = await this.prisma.additionalFee.findFirst({ where, select });
        break;
    }
    if (!row) {
      throw new NotFoundException();
    }
  }

  private async assertUnused(kind: DirectoryKind, id: number): Promise<void> {
    switch (kind) {
      case 'workplace': {
        const used = await this.prisma.workDay.count({
          where: { workplaceId: id },
        });
        if (used > 0) {
          throw new ConflictException('Workplace is used by a work day');
        }
        return;
      }
      case 'client': {
        const onWorkDay = await this.prisma.workDayClient.count({
          where: { clientId: id },
        });
        const onLog = await this.prisma.treatmentLog.count({
          where: { clientId: id },
        });
        if (onWorkDay > 0 || onLog > 0) {
          throw new ConflictException('Client is used by a work day');
        }
        return;
      }
      case 'treatmentType': {
        const used = await this.prisma.treatmentLog.count({
          where: { treatmentTypeId: id },
        });
        if (used > 0) {
          throw new ConflictException('Treatment type is used by a log');
        }
        return;
      }
      case 'additionalFee': {
        const used = await this.prisma.treatmentLog.count({
          where: { additionalFeeId: id },
        });
        if (used > 0) {
          throw new ConflictException('Additional fee is used by a log');
        }
        return;
      }
    }
  }
}
