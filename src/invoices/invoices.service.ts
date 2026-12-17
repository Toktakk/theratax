import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculateDayPay } from '../tax-engine/day-pay.js';
import {
  isoDate,
  isSupportedDate,
  isWeekend,
  londonToday,
} from '../tax-engine/tax-year.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from '../work-days/dates.js';
import { clientLabel } from '../treatments/client-label.js';
import { buildLines, treatmentDescription } from './build-lines.js';
import type { CreateInvoiceDto } from './dto/create-invoice.dto.js';
import { invoiceCode } from './invoice-code.js';
import { addCivilDays, resolvePeriod } from './period.js';
import { addressLines, invoiceHeader, renderInvoicePdf } from './render-pdf.js';

const invoiceInclude = {
  lines: { orderBy: { position: 'asc' as const } },
} satisfies Prisma.InvoiceInclude;

type InvoiceRow = Prisma.InvoiceGetPayload<{ include: typeof invoiceInclude }>;

type RecipientAddress = {
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  postcode: string | null;
};

type Draft = {
  recipientType: 'workplace' | 'client';
  recipientId: number;
  recipientName: string;
  recipientAddress: RecipientAddress;
  periodStart: string;
  periodEnd: string;
  lines: Array<{
    description: string;
    occurredOn: string;
    amountPence: number;
  }>;
  amountPence: number;
};

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'P2002'
  );
}

function uniqueTargets(error: unknown): string[] {
  if (
    typeof error !== 'object' ||
    error === null ||
    !('code' in error) ||
    error.code !== 'P2002' ||
    !('meta' in error)
  ) {
    return [];
  }
  const meta = error.meta;
  if (typeof meta !== 'object' || meta === null || !('target' in meta)) {
    return [];
  }
  const target = meta.target;
  if (Array.isArray(target)) return target.map((part) => String(part));
  if (typeof target === 'string') return [target];
  return [];
}

function isCalendarDate(civil: string): boolean {
  const [dayText, monthText, yearText] = civil.split('-');
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const utc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function shownStatus(
  status: 'sent' | 'paid',
  dueOn: string,
  today: string,
): 'sent' | 'paid' | 'overdue' {
  if (status === 'sent' && isoDate(dueOn) < isoDate(today)) {
    return 'overdue';
  }
  return status;
}

function toInvoice(row: InvoiceRow, today = londonToday()) {
  const dueOn = noonUtcToCivilDate(row.dueOn);
  const lines = [...row.lines].sort(
    (left, right) => left.position - right.position,
  );
  return {
    id: row.id,
    number: row.number,
    recipientType: row.recipientType,
    recipientId: row.recipientId,
    recipientName: row.recipientName,
    recipientAddressLines: addressLines({
      addressLine1: row.recipientAddressLine1,
      addressLine2: row.recipientAddressLine2,
      city: row.recipientCity,
      postcode: row.recipientPostcode,
    }),
    periodStart: noonUtcToCivilDate(row.periodStart),
    periodEnd: noonUtcToCivilDate(row.periodEnd),
    issuedOn: noonUtcToCivilDate(row.issuedOn),
    dueOn,
    paidOn: row.paidOn === null ? null : noonUtcToCivilDate(row.paidOn),
    status: shownStatus(row.status, dueOn, today),
    amountPence: row.amountPence,
    lines: lines.map((line) => ({
      description: line.description,
      occurredOn: noonUtcToCivilDate(line.occurredOn),
      amountPence: line.amountPence,
    })),
  };
}

function toPreview(draft: Draft) {
  return {
    recipientType: draft.recipientType,
    recipientName: draft.recipientName,
    recipientAddressLines: addressLines(draft.recipientAddress),
    periodStart: draft.periodStart,
    periodEnd: draft.periodEnd,
    lines: draft.lines,
    amountPence: draft.amountPence,
  };
}

@Injectable()
export class InvoicesService {
  constructor(private readonly prisma: PrismaService) {}

  async preview(userId: number, dto: CreateInvoiceDto) {
    return toPreview(await this.draft(userId, dto));
  }

  async create(userId: number, dto: CreateInvoiceDto) {
    const draft = await this.draft(userId, dto);
    const issuedOn = londonToday();
    const dueOn = addCivilDays(issuedOn, 14);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      try {
        return await this.saveInvoice(userId, draft, issuedOn, dueOn);
      } catch (error) {
        if (error instanceof ConflictException) throw error;
        const numberClash = uniqueTargets(error).some((field) =>
          field.toLowerCase().includes('number'),
        );
        if (numberClash && attempt < 7) continue;
        if (isUniqueViolation(error)) {
          throw new ConflictException(
            'An invoice already exists for that recipient and period',
          );
        }
        throw error;
      }
    }
    throw new ConflictException(
      'An invoice already exists for that recipient and period',
    );
  }

  private async saveInvoice(
    userId: number,
    draft: Draft,
    issuedOn: string,
    dueOn: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.invoice.findFirst({
        where: {
          userId,
          recipientType: draft.recipientType,
          recipientId: draft.recipientId,
          periodStart: civilDateToNoonUtc(draft.periodStart),
          periodEnd: civilDateToNoonUtc(draft.periodEnd),
        },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(
          'An invoice already exists for that recipient and period',
        );
      }
      const created = await tx.invoice.create({
        data: {
          number: invoiceCode(),
          recipientType: draft.recipientType,
          recipientId: draft.recipientId,
          recipientName: draft.recipientName,
          recipientAddressLine1: draft.recipientAddress.addressLine1,
          recipientAddressLine2: draft.recipientAddress.addressLine2,
          recipientCity: draft.recipientAddress.city,
          recipientPostcode: draft.recipientAddress.postcode,
          periodStart: civilDateToNoonUtc(draft.periodStart),
          periodEnd: civilDateToNoonUtc(draft.periodEnd),
          issuedOn: civilDateToNoonUtc(issuedOn),
          dueOn: civilDateToNoonUtc(dueOn),
          status: 'sent',
          amountPence: draft.amountPence,
          userId,
          lines: {
            create: draft.lines.map((line, index) => ({
              position: index + 1,
              description: line.description,
              occurredOn: civilDateToNoonUtc(line.occurredOn),
              amountPence: line.amountPence,
            })),
          },
        },
        include: invoiceInclude,
      });
      return toInvoice(created);
    });
  }

  async list(userId: number) {
    const rows = await this.prisma.invoice.findMany({
      where: { userId },
      include: invoiceInclude,
      orderBy: [{ issuedOn: 'desc' }, { id: 'desc' }],
    });
    return rows.map((row) => toInvoice(row));
  }

  async findOne(userId: number, id: number) {
    const row = await this.prisma.invoice.findFirst({
      where: { id, userId },
      include: invoiceInclude,
    });
    if (!row) {
      throw new NotFoundException();
    }
    return toInvoice(row);
  }

  async pay(userId: number, id: number) {
    const existing = await this.prisma.invoice.findFirst({
      where: { id, userId },
      select: { status: true },
    });
    if (!existing) {
      throw new NotFoundException();
    }
    if (existing.status === 'paid') {
      throw new ConflictException('Invoice is already paid');
    }
    await this.prisma.invoice.update({
      where: { id },
      data: {
        status: 'paid',
        paidOn: civilDateToNoonUtc(londonToday()),
      },
    });
    return this.findOne(userId, id);
  }

  async pdf(userId: number, id: number): Promise<Uint8Array> {
    const invoice = await this.findOne(userId, id);
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        businessName: true,
        addressLine1: true,
        addressLine2: true,
        city: true,
        postcode: true,
      },
    });
    if (!user) {
      throw new NotFoundException();
    }
    const header = invoiceHeader(user);
    return renderInvoicePdf({
      number: invoice.number,
      recipientName: invoice.recipientName,
      recipientAddressLines: invoice.recipientAddressLines,
      amountPence: invoice.amountPence,
      businessName: header.businessName,
      addressLines: header.addressLines,
      email: user.email,
      issuedOn: invoice.issuedOn,
      dueOn: invoice.dueOn,
      periodStart: invoice.periodStart,
      periodEnd: invoice.periodEnd,
      lines: invoice.lines,
    });
  }

  private async draft(userId: number, dto: CreateInvoiceDto): Promise<Draft> {
    if (!isCalendarDate(dto.periodStart) || !isSupportedDate(dto.periodStart)) {
      throw new BadRequestException('Date is outside a supported tax year');
    }
    const period = resolvePeriod(dto.periodKind, dto.periodStart);
    const recipient = await this.recipient(
      userId,
      dto.recipientType,
      dto.recipientId,
    );
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        weekdayGuaranteePence: true,
        weekendGuaranteePence: true,
      },
    });
    const days = await this.loadDays(
      userId,
      dto.recipientType,
      dto.recipientId,
      period.periodStart,
      period.periodEnd,
    );
    if (!user) {
      throw new NotFoundException();
    }

    const workplaceRecipient = dto.recipientType === 'workplace';
    const lines = buildLines(
      days
        .filter((day) => day.treatmentLogs.length > 0)
        .map((day) => {
          const occurredOn = noonUtcToCivilDate(day.occurredOn);
          const earnedPence = day.treatmentLogs.reduce(
            (sum, log) => sum + log.amountPence,
            0,
          );
          const pay = calculateDayPay({
            earnedPence,
            logCount: day.treatmentLogs.length,
            weekend: isWeekend(occurredOn),
            weekdayGuaranteePence: user.weekdayGuaranteePence,
            weekendGuaranteePence: user.weekendGuaranteePence,
          });
          return {
            occurredOn,
            topUpPence: pay.topUpPence,
            workplaceRecipient,
            rows: day.treatmentLogs.map((log) => ({
              description: treatmentDescription({
                clientName: clientLabel(log.client, log.clientNumber),
                treatmentTypeName: log.treatmentType?.name ?? null,
                hours: log.hours,
                minutes: log.minutes,
              }),
              amountPence: log.amountPence,
            })),
          };
        }),
    );
    if (lines.length === 0) {
      throw new BadRequestException('No treatments in that period');
    }
    return {
      recipientType: dto.recipientType,
      recipientId: dto.recipientId,
      recipientName: recipient.name,
      recipientAddress: recipient.address,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      lines,
      amountPence: lines.reduce((sum, line) => sum + line.amountPence, 0),
    };
  }

  private async recipient(
    userId: number,
    recipientType: 'workplace' | 'client',
    recipientId: number,
  ): Promise<{ name: string; address: RecipientAddress }> {
    if (recipientType === 'workplace') {
      const workplace = await this.prisma.workplace.findFirst({
        where: { id: recipientId, userId },
        select: {
          name: true,
          addressLine1: true,
          addressLine2: true,
          city: true,
          postcode: true,
        },
      });
      if (!workplace) {
        throw new NotFoundException();
      }
      return {
        name: workplace.name,
        address: {
          addressLine1: workplace.addressLine1,
          addressLine2: workplace.addressLine2,
          city: workplace.city,
          postcode: workplace.postcode,
        },
      };
    }
    const client = await this.prisma.client.findFirst({
      where: { id: recipientId, userId },
      select: { name: true },
    });
    if (!client) {
      throw new NotFoundException();
    }
    return {
      name: client.name,
      address: {
        addressLine1: null,
        addressLine2: null,
        city: null,
        postcode: null,
      },
    };
  }

  private loadDays(
    userId: number,
    recipientType: 'workplace' | 'client',
    recipientId: number,
    periodStart: string,
    periodEnd: string,
  ) {
    const occurredOn = {
      gte: civilDateToNoonUtc(periodStart),
      lte: civilDateToNoonUtc(periodEnd),
    };
    return this.prisma.workDay.findMany({
      where: {
        userId,
        occurredOn,
        ...(recipientType === 'workplace' ? { workplaceId: recipientId } : {}),
        treatmentLogs: {
          some: recipientType === 'client' ? { clientId: recipientId } : {},
        },
      },
      orderBy: { occurredOn: 'asc' },
      select: {
        occurredOn: true,
        treatmentLogs: {
          where:
            recipientType === 'client' ? { clientId: recipientId } : undefined,
          orderBy: { clientNumber: 'asc' },
          select: {
            hours: true,
            minutes: true,
            amountPence: true,
            clientNumber: true,
            client: { select: { name: true, automatic: true } },
            treatmentType: { select: { name: true } },
          },
        },
      },
    });
  }
}
