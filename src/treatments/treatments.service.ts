import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculateDayPay } from '../tax-engine/day-pay.js';
import { treatmentBasePence } from '../tax-engine/treatment-amount.js';
import {
  isSupportedTaxYear,
  isWeekend,
  taxYearWindow,
} from '../tax-engine/tax-year.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from '../work-days/dates.js';
import { clientLabel } from './client-label.js';
import type { CreateTreatmentLogDto } from './dto/create-treatment-log.dto.js';
import type { UpdateTreatmentLogDto } from './dto/update-treatment-log.dto.js';

const treatmentLogSelect = {
  id: true,
  clientNumber: true,
  hours: true,
  minutes: true,
  basePence: true,
  feePence: true,
  amountPence: true,
  client: { select: { id: true, name: true, automatic: true } },
  treatmentType: {
    select: { id: true, name: true, hourlyRatePence: true },
  },
  additionalFee: {
    select: { id: true, name: true, amountPence: true },
  },
  workDay: {
    select: {
      occurredOn: true,
      workplace: { select: { id: true, name: true } },
    },
  },
} as const;

type NamedRow = { id: number; name: string };

type ClientRow = NamedRow & { automatic: boolean };

type TreatmentLogRow = {
  id: number;
  clientNumber: number;
  hours: number;
  minutes: number;
  basePence: number;
  feePence: number;
  amountPence: number;
  client: ClientRow;
  treatmentType: (NamedRow & { hourlyRatePence: number }) | null;
  additionalFee: (NamedRow & { amountPence: number }) | null;
  workDay: {
    occurredOn: Date;
    workplace: NamedRow | null;
  };
};

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

function toTreatmentLog(row: TreatmentLogRow) {
  return {
    id: row.id,
    occurredOn: noonUtcToCivilDate(row.workDay.occurredOn),
    clientNumber: row.clientNumber,
    client: {
      id: row.client.id,
      name: clientLabel(row.client, row.clientNumber),
      automatic: row.client.automatic,
    },
    workplace: row.workDay.workplace,
    treatmentType: row.treatmentType,
    additionalFee: row.additionalFee,
    hours: row.hours,
    minutes: row.minutes,
    basePence: row.basePence,
    feePence: row.feePence,
    amountPence: row.amountPence,
  };
}

@Injectable()
export class TreatmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, date: string, dto: CreateTreatmentLogDto) {
    const workDay = await this.findWorkDay(userId, date);
    if (dto.clientNumber != null && dto.clientId != null) {
      throw new BadRequestException('Enter a client number.');
    }
    if (dto.clientNumber == null) {
      return this.createNext(
        userId,
        workDay.id,
        workDay.user.defaultHourlyRatePence,
        dto,
        dto.clientId,
      );
    }
    const clientNumber = dto.clientNumber;
    const link = await this.prisma.workDayClient.findUnique({
      where: {
        workDayId_clientNumber: {
          workDayId: workDay.id,
          clientNumber,
        },
      },
      select: { clientId: true },
    });
    if (!link) {
      throw new BadRequestException('Client number is not on this work day');
    }

    const existing = await this.prisma.treatmentLog.findUnique({
      where: {
        workDayId_clientNumber: {
          workDayId: workDay.id,
          clientNumber,
        },
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('That client number is already logged');
    }

    const hourlyRatePence = await this.hourlyRatePence(
      userId,
      dto.treatmentTypeId,
      workDay.user.defaultHourlyRatePence,
    );
    const feePence = await this.feePence(userId, dto.additionalFeeId);
    if (dto.hours * 60 + dto.minutes === 0) {
      throw new BadRequestException('Treatment time is empty');
    }

    const basePence = treatmentBasePence(
      hourlyRatePence,
      dto.hours,
      dto.minutes,
    );
    try {
      const created = await this.prisma.treatmentLog.create({
        data: {
          hours: dto.hours,
          minutes: dto.minutes,
          basePence,
          feePence,
          amountPence: basePence + feePence,
          clientNumber,
          userId,
          workDayId: workDay.id,
          clientId: link.clientId,
          treatmentTypeId: dto.treatmentTypeId ?? null,
          additionalFeeId: dto.additionalFeeId ?? null,
        },
        select: treatmentLogSelect,
      });
      return toTreatmentLog(created);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('That client number is already logged');
      }
      throw error;
    }
  }

  private async createNext(
    userId: number,
    workDayId: number,
    defaultHourlyRatePence: number,
    dto: CreateTreatmentLogDto,
    chosenClientId?: number,
  ) {
    if (dto.hours * 60 + dto.minutes === 0) {
      throw new BadRequestException('Treatment time is empty');
    }
    const hourlyRatePence = await this.hourlyRatePence(
      userId,
      dto.treatmentTypeId,
      defaultHourlyRatePence,
    );
    const feePence = await this.feePence(userId, dto.additionalFeeId);
    const basePence = treatmentBasePence(
      hourlyRatePence,
      dto.hours,
      dto.minutes,
    );

    return this.prisma.$transaction(async (tx) => {
      const day = await tx.workDay.findFirst({
        where: { id: workDayId, userId },
        select: {
          id: true,
          workplaceId: true,
          clients: {
            orderBy: { clientNumber: 'asc' },
            select: { clientId: true, clientNumber: true },
          },
        },
      });
      if (!day) {
        throw new NotFoundException('Work day was not found');
      }
      if (day.workplaceId === null) {
        throw new BadRequestException('Enter a client number.');
      }

      const logged = await tx.treatmentLog.findMany({
        where: { workDayId: day.id },
        select: { clientNumber: true },
      });
      const clientNumber =
        logged.reduce((max, log) => Math.max(max, log.clientNumber), 0) + 1;

      let clientId: number;
      if (chosenClientId != null) {
        const chosen = day.clients.find(
          (client) => client.clientId === chosenClientId,
        );
        if (!chosen) {
          throw new NotFoundException();
        }
        const already = await tx.treatmentLog.findFirst({
          where: { workDayId: day.id, clientId: chosenClientId },
          select: { id: true },
        });
        if (already) {
          throw new ConflictException('That client is already logged');
        }
        clientId = chosenClientId;
      } else {
        const createdClient = await tx.client.create({
          data: {
            userId,
            name: `~${day.id}-${clientNumber}`,
            automatic: true,
          },
          select: { id: true },
        });
        clientId = createdClient.id;
      }

      try {
        const created = await tx.treatmentLog.create({
          data: {
            hours: dto.hours,
            minutes: dto.minutes,
            basePence,
            feePence,
            amountPence: basePence + feePence,
            clientNumber,
            userId,
            workDayId: day.id,
            clientId,
            treatmentTypeId: dto.treatmentTypeId ?? null,
            additionalFeeId: dto.additionalFeeId ?? null,
          },
          select: treatmentLogSelect,
        });
        return toTreatmentLog(created);
      } catch (error) {
        if (isUniqueViolation(error)) {
          throw new ConflictException('That client number is already logged');
        }
        throw error;
      }
    });
  }

  async update(
    userId: number,
    date: string,
    id: number,
    dto: UpdateTreatmentLogDto,
  ) {
    const workDay = await this.findWorkDay(userId, date);
    const existing = await this.prisma.treatmentLog.findFirst({
      where: { id, userId, workDayId: workDay.id },
      select: {
        id: true,
        treatmentTypeId: true,
        feePence: true,
      },
    });
    if (!existing) {
      throw new NotFoundException();
    }
    await this.assertDayNotOnInvoice(workDay.id);
    if (dto.hours * 60 + dto.minutes === 0) {
      throw new BadRequestException('Treatment time is empty');
    }

    const hourlyRatePence = await this.hourlyRatePence(
      userId,
      existing.treatmentTypeId,
      workDay.user.defaultHourlyRatePence,
    );
    const basePence = treatmentBasePence(
      hourlyRatePence,
      dto.hours,
      dto.minutes,
    );
    const updated = await this.prisma.treatmentLog.update({
      where: { id: existing.id },
      data: {
        hours: dto.hours,
        minutes: dto.minutes,
        basePence,
        amountPence: basePence + existing.feePence,
      },
      select: treatmentLogSelect,
    });
    return toTreatmentLog(updated);
  }

  async summary(userId: number, date: string) {
    const workDay = await this.findWorkDay(userId, date);
    const logs = await this.prisma.treatmentLog.findMany({
      where: { workDayId: workDay.id, userId },
      orderBy: { clientNumber: 'asc' },
      select: treatmentLogSelect,
    });
    const earnedPence = logs.reduce((sum, log) => sum + log.amountPence, 0);
    const massageMinutes = logs.reduce(
      (sum, log) => sum + log.hours * 60 + log.minutes,
      0,
    );
    const occurredOn = noonUtcToCivilDate(workDay.occurredOn);
    const weekend = isWeekend(occurredOn);
    const pay = calculateDayPay({
      earnedPence,
      logCount: logs.length,
      weekend,
      weekdayGuaranteePence: workDay.user.weekdayGuaranteePence,
      weekendGuaranteePence: workDay.user.weekendGuaranteePence,
    });
    return {
      occurredOn,
      weekend,
      logs: logs.map((log) => toTreatmentLog(log)),
      earnedPence,
      guaranteePence: pay.guaranteePence,
      receivedPence: pay.receivedPence,
      topUpPence: pay.topUpPence,
      massageMinutes,
    };
  }

  async income(userId: number, taxYear: number) {
    if (!isSupportedTaxYear(taxYear)) {
      throw new BadRequestException('Tax year is not supported');
    }
    const window = taxYearWindow(taxYear);
    const rows = await this.prisma.treatmentLog.findMany({
      where: {
        userId,
        workDay: {
          occurredOn: {
            gte: civilDateToNoonUtc(window.periodStart),
            lte: civilDateToNoonUtc(window.periodEnd),
          },
        },
      },
      select: treatmentLogSelect,
      orderBy: [{ workDay: { occurredOn: 'desc' } }, { clientNumber: 'asc' }],
    });
    return {
      taxYear: window.label,
      rows: rows.map((row) => toTreatmentLog(row)),
    };
  }

  private async assertDayNotOnInvoice(workDayId: number): Promise<void> {
    const day = await this.prisma.workDay.findUnique({
      where: { id: workDayId },
      select: {
        userId: true,
        occurredOn: true,
        workplaceId: true,
        treatmentLogs: { select: { clientId: true } },
      },
    });
    if (!day) {
      return;
    }
    const occurredOn = civilDateToNoonUtc(noonUtcToCivilDate(day.occurredOn));
    const clientIds = [
      ...new Set(day.treatmentLogs.map((log) => log.clientId)),
    ];
    const recipient: Prisma.InvoiceWhereInput[] = [];
    if (day.workplaceId !== null) {
      recipient.push({
        recipientType: 'workplace',
        recipientId: day.workplaceId,
      });
    }
    if (clientIds.length > 0) {
      recipient.push({
        recipientType: 'client',
        recipientId: { in: clientIds },
      });
    }
    if (recipient.length === 0) {
      return;
    }
    const invoice = await this.prisma.invoice.findFirst({
      where: {
        userId: day.userId,
        periodStart: { lte: occurredOn },
        periodEnd: { gte: occurredOn },
        OR: recipient,
      },
      select: { id: true },
    });
    if (invoice) {
      throw new ConflictException('That day is already on an invoice');
    }
  }

  private async findWorkDay(userId: number, date: string) {
    const workDay = await this.prisma.workDay.findUnique({
      where: {
        userId_occurredOn: {
          userId,
          occurredOn: civilDateToNoonUtc(date),
        },
      },
      select: {
        id: true,
        occurredOn: true,
        user: {
          select: {
            defaultHourlyRatePence: true,
            weekdayGuaranteePence: true,
            weekendGuaranteePence: true,
          },
        },
      },
    });
    if (!workDay) {
      throw new NotFoundException('Work day was not found');
    }
    return workDay;
  }

  private async hourlyRatePence(
    userId: number,
    treatmentTypeId: number | null | undefined,
    defaultHourlyRatePence: number,
  ): Promise<number> {
    if (treatmentTypeId == null) {
      return defaultHourlyRatePence;
    }
    const treatmentType = await this.prisma.treatmentType.findFirst({
      where: { id: treatmentTypeId, userId },
      select: { hourlyRatePence: true },
    });
    if (!treatmentType) {
      throw new NotFoundException();
    }
    return treatmentType.hourlyRatePence;
  }

  private async feePence(
    userId: number,
    additionalFeeId: number | null | undefined,
  ): Promise<number> {
    if (additionalFeeId == null) {
      return 0;
    }
    const additionalFee = await this.prisma.additionalFee.findFirst({
      where: { id: additionalFeeId, userId },
      select: { amountPence: true },
    });
    if (!additionalFee) {
      throw new NotFoundException();
    }
    return additionalFee.amountPence;
  }
}
