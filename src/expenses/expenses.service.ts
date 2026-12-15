import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  isInTaxYear,
  isSupportedDate,
  isSupportedTaxYear,
  taxYearWindow,
} from '../tax-engine/tax-year.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from '../work-days/dates.js';
import type { CreateExpenseDto } from './dto/create-expense.dto.js';

const expenseInclude = { receipt: true } as const;

type ExpenseRow = {
  id: number;
  occurredOn: Date;
  payee: string;
  detail: string;
  amountPence: number;
  receipt: { expenseId: number } | null;
};

function toExpense(row: ExpenseRow) {
  return {
    id: row.id,
    occurredOn: noonUtcToCivilDate(row.occurredOn),
    payee: row.payee,
    detail: row.detail,
    amountPence: row.amountPence,
    hasReceipt: row.receipt != null,
  };
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateExpenseDto) {
    if (!isSupportedDate(dto.occurredOn)) {
      throw new BadRequestException('Date is outside a supported tax year');
    }
    const created = await this.prisma.expense.create({
      data: {
        occurredOn: civilDateToNoonUtc(dto.occurredOn),
        payee: dto.payee,
        detail: dto.detail,
        amountPence: dto.amountPence,
        userId,
      },
      include: expenseInclude,
    });
    return toExpense(created);
  }

  async list(userId: number, taxYear: number) {
    if (!isSupportedTaxYear(taxYear)) {
      throw new BadRequestException('Tax year is not supported');
    }
    const rows = await this.prisma.expense.findMany({
      where: { userId },
      include: expenseInclude,
      orderBy: [{ occurredOn: 'desc' }, { id: 'desc' }],
    });
    return {
      taxYear: taxYearWindow(taxYear).label,
      rows: rows
        .filter((row) =>
          isInTaxYear(noonUtcToCivilDate(row.occurredOn), taxYear),
        )
        .map((row) => toExpense(row)),
    };
  }

  async findOne(userId: number, id: number) {
    const row = await this.prisma.expense.findFirst({
      where: { id, userId },
      include: expenseInclude,
    });
    if (!row) {
      throw new NotFoundException();
    }
    return toExpense(row);
  }
}
