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
import { EXPENSE_CATEGORIES, expenseCategory } from './expense-categories.js';
import type { CreateExpenseDto } from './dto/create-expense.dto.js';

const expenseInclude = { receipt: true } as const;

type ExpenseRow = {
  id: number;
  occurredOn: Date;
  payee: string;
  detail: string;
  amountPence: number;
  category: string;
  receipt: { expenseId: number } | null;
};

function toExpense(row: ExpenseRow) {
  const category = expenseCategory(row.category);
  return {
    id: row.id,
    occurredOn: noonUtcToCivilDate(row.occurredOn),
    payee: row.payee,
    detail: row.detail,
    amountPence: row.amountPence,
    category: row.category,
    treatment: category?.treatment ?? 'not_allowable',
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
        category: dto.category,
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
      categories: EXPENSE_CATEGORIES,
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

  async updateCategory(userId: number, id: number, category: string) {
    const known = expenseCategory(category);
    if (!known) {
      throw new BadRequestException('Choose an expense type.');
    }
    const existing = await this.prisma.expense.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException();
    }
    const updated = await this.prisma.expense.update({
      where: { id },
      data: { category: known.id },
      include: expenseInclude,
    });
    return toExpense(updated);
  }
}
