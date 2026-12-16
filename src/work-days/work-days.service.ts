import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { isSupportedDate } from '../tax-engine/tax-year.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from './dates.js';
import type { PutWorkDayDto } from './dto/put-work-day.dto.js';

type NamedRow = { id: number; name: string };

type WorkDayClientRow = {
  clientNumber: number;
  id: number;
  name: string;
};

type WorkDayResponse = {
  occurredOn: string;
  workplace: NamedRow | null;
  clients: WorkDayClientRow[];
};

function clientsInOrder(
  clientIds: number[],
  rows: NamedRow[],
): WorkDayClientRow[] {
  return clientIds.map((clientId, index) => {
    const row = rows.find((client) => client.id === clientId);
    if (!row) {
      throw new NotFoundException();
    }
    return {
      clientNumber: index + 1,
      id: row.id,
      name: row.name,
    };
  });
}

@Injectable()
export class WorkDaysService {
  constructor(private readonly prisma: PrismaService) {}

  async save(userId: number, dto: PutWorkDayDto): Promise<WorkDayResponse> {
    if (!isSupportedDate(dto.occurredOn)) {
      throw new BadRequestException('Date is outside a supported tax year');
    }
    if (new Set(dto.clientIds).size !== dto.clientIds.length) {
      throw new BadRequestException('A client id is listed more than once');
    }
    const workplaceId = dto.workplaceId ?? null;
    if (workplaceId === null && dto.clientIds.length === 0) {
      throw new BadRequestException(
        'Choose a workplace or at least one client',
      );
    }

    const occurredOn = civilDateToNoonUtc(dto.occurredOn);

    return this.prisma.$transaction(async (tx) => {
      let workplace: NamedRow | null = null;
      if (workplaceId !== null) {
        workplace = await tx.workplace.findFirst({
          where: { id: workplaceId, userId },
          select: { id: true, name: true },
        });
        if (!workplace) {
          throw new NotFoundException();
        }
      }

      const ownedClients =
        dto.clientIds.length === 0
          ? []
          : await tx.client.findMany({
              where: { userId, id: { in: dto.clientIds } },
              select: { id: true, name: true },
            });
      if (ownedClients.length !== dto.clientIds.length) {
        throw new NotFoundException();
      }

      const existing = await tx.workDay.findUnique({
        where: { userId_occurredOn: { userId, occurredOn } },
        select: { id: true },
      });

      let workDayId: number;
      if (existing) {
        await this.assertInvoiceAllowsEdit(tx, existing.id);
        const blocked = await this.clientsRemovedWhileReferenced(
          tx,
          existing.id,
          dto.clientIds,
        );
        if (blocked.length > 0) {
          throw new ConflictException(
            'A saved treatment still uses that client',
          );
        }
        await tx.workDay.update({
          where: { id: existing.id },
          data: { workplaceId: workplace?.id ?? null },
        });
        await tx.workDayClient.deleteMany({
          where: { workDayId: existing.id },
        });
        workDayId = existing.id;
      } else {
        const created = await tx.workDay.create({
          data: { occurredOn, userId, workplaceId: workplace?.id ?? null },
          select: { id: true },
        });
        workDayId = created.id;
      }

      if (dto.clientIds.length > 0) {
        await tx.workDayClient.createMany({
          data: dto.clientIds.map((clientId, index) => ({
            workDayId,
            clientId,
            clientNumber: index + 1,
          })),
        });
      }

      return {
        occurredOn: noonUtcToCivilDate(occurredOn),
        workplace,
        clients: clientsInOrder(dto.clientIds, ownedClients),
      };
    });
  }

  async findByDate(userId: number, date: string): Promise<WorkDayResponse> {
    const occurredOn = civilDateToNoonUtc(date);
    const day = await this.prisma.workDay.findUnique({
      where: { userId_occurredOn: { userId, occurredOn } },
      select: {
        occurredOn: true,
        workplace: { select: { id: true, name: true } },
        clients: {
          orderBy: { clientNumber: 'asc' },
          select: {
            clientNumber: true,
            client: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!day) {
      throw new NotFoundException('Work day was not found');
    }
    return {
      occurredOn: noonUtcToCivilDate(day.occurredOn),
      workplace: day.workplace,
      clients: day.clients.map((link) => ({
        clientNumber: link.clientNumber,
        id: link.client.id,
        name: link.client.name,
      })),
    };
  }

  private async assertInvoiceAllowsEdit(
    tx: Prisma.TransactionClient,
    workDayId: number,
  ): Promise<void> {
    const day = await tx.workDay.findUnique({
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
    const invoice = await tx.invoice.findFirst({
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

  private async clientsRemovedWhileReferenced(
    tx: Prisma.TransactionClient,
    workDayId: number,
    nextClientIds: number[],
  ): Promise<number[]> {
    const current = await tx.workDayClient.findMany({
      where: { workDayId },
      select: { clientId: true },
    });
    const next = new Set(nextClientIds);
    const removedIds = current
      .map((row) => row.clientId)
      .filter((clientId) => !next.has(clientId));
    if (removedIds.length === 0) {
      return [];
    }
    const referenced = await tx.treatmentLog.findMany({
      where: { workDayId, clientId: { in: removedIds } },
      select: { clientId: true },
    });
    return referenced.map((row) => row.clientId);
  }
}
