import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { countsTowardTax } from '../expenses/expense-categories.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { civilDateToNoonUtc, noonUtcToCivilDate } from '../work-days/dates.js';
import { calculateTaxSummary } from './calculate-tax.js';
import { calculateDayPay } from './day-pay.js';
import {
  buildRecentActivity,
  RECENT_LIMIT,
  type RecentActivityRow,
} from './recent-activity.js';
import {
  calendarMonthKey,
  cashflowMonths,
  currentTaxYearStart,
  isoDate,
  isSupportedTaxYear,
  isWeekend,
  londonCalendar,
  londonToday,
  shiftMonth,
  taxYearProgress,
  taxYearWindow,
} from './tax-year.js';

type YearFigures = {
  incomePence: number;
  expensePence: number;
  taxSetAsidePence: number;
  incomeByMonth: Map<string, number>;
  expenseByMonth: Map<string, number>;
  receiptsFiled: number;
  receiptsTotal: number;
};

type RecentItem = RecentActivityRow;

@Injectable()
export class TaxSummaryService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(userId: number, taxYear: number) {
    if (!isSupportedTaxYear(taxYear)) {
      throw new BadRequestException('Tax year is not supported');
    }
    const figures = await this.yearFigures(userId, taxYear);
    const calculated = calculateTaxSummary(
      {
        incomePence: figures.incomePence,
        allowableExpensesPence: figures.expensePence,
      },
      taxYear,
    );
    return {
      taxYear: calculated.taxYear,
      periodStart: calculated.periodStart,
      periodEnd: calculated.periodEnd,
      incomePence: calculated.incomePence,
      allowableExpensesPence: calculated.allowableExpensesPence,
      netProfitPence: calculated.netProfitPence,
      taxableProfitPence: calculated.taxableProfitPence,
      incomeTaxPence: calculated.incomeTaxPence,
      class4NationalInsurancePence: calculated.class4NationalInsurancePence,
      estimatedTaxOwedPence: calculated.estimatedTaxOwedPence,
      class2: calculated.class2,
      taxSetAsidePence: figures.taxSetAsidePence,
      assumptions: calculated.assumptions,
      disclaimer: calculated.disclaimer,
    };
  }

  async setAside(userId: number, taxSetAsidePence: number) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { taxSetAsidePence },
      select: { taxSetAsidePence: true },
    });
    return { taxSetAsidePence: user.taxSetAsidePence };
  }

  async dashboard(userId: number) {
    const now = new Date();
    const today = londonToday(now);
    const calendar = londonCalendar(now);
    const thisMonth = calendarMonthKey(calendar.year, calendar.month);
    const previous = shiftMonth(calendar.year, calendar.month, -1);
    const lastMonth = calendarMonthKey(previous.year, previous.month);
    const recent = await this.recent(userId);
    const startYear = currentTaxYearStart(now);
    const months = cashflowMonths(now);

    if (!isSupportedTaxYear(startYear, now)) {
      return {
        today,
        incomeThisMonthPence: 0,
        expenseThisMonthPence: 0,
        incomeLastMonthPence: 0,
        profitTaxYearPence: 0,
        estimatedTaxOwedPence: 0,
        cashflow: months.map((month) => ({
          month,
          incomePence: 0,
          expensePence: 0,
        })),
        receiptsFiled: 0,
        receiptsTotal: 0,
        taxYearProgress: taxYearProgress(now),
        recent,
      };
    }

    const figures = await this.yearFigures(userId, startYear);
    const calculated = calculateTaxSummary(
      {
        incomePence: figures.incomePence,
        allowableExpensesPence: figures.expensePence,
      },
      startYear,
    );
    return {
      today,
      incomeThisMonthPence: figures.incomeByMonth.get(thisMonth) ?? 0,
      expenseThisMonthPence: figures.expenseByMonth.get(thisMonth) ?? 0,
      incomeLastMonthPence: figures.incomeByMonth.get(lastMonth) ?? 0,
      profitTaxYearPence: calculated.netProfitPence,
      estimatedTaxOwedPence: calculated.estimatedTaxOwedPence,
      cashflow: months.map((month) => ({
        month,
        incomePence: figures.incomeByMonth.get(month) ?? 0,
        expensePence: figures.expenseByMonth.get(month) ?? 0,
      })),
      receiptsFiled: figures.receiptsFiled,
      receiptsTotal: figures.receiptsTotal,
      taxYearProgress: taxYearProgress(now),
      recent,
    };
  }

  private async yearFigures(
    userId: number,
    taxYear: number,
  ): Promise<YearFigures> {
    const window = taxYearWindow(taxYear);
    const occurredOn = {
      gte: civilDateToNoonUtc(window.periodStart),
      lte: civilDateToNoonUtc(window.periodEnd),
    };
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        weekdayGuaranteePence: true,
        weekendGuaranteePence: true,
        taxSetAsidePence: true,
      },
    });
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }

    const logs = await this.prisma.treatmentLog.findMany({
      where: { userId, workDay: { occurredOn } },
      select: {
        amountPence: true,
        workDayId: true,
        workDay: { select: { occurredOn: true } },
      },
    });
    const days = new Map<
      number,
      { occurredOn: Date; earnedPence: number; logCount: number }
    >();
    for (const log of logs) {
      const day = days.get(log.workDayId);
      if (day) {
        day.earnedPence += log.amountPence;
        day.logCount += 1;
      } else {
        days.set(log.workDayId, {
          occurredOn: log.workDay.occurredOn,
          earnedPence: log.amountPence,
          logCount: 1,
        });
      }
    }

    const incomeByMonth = new Map<string, number>();
    let incomePence = 0;
    for (const day of days.values()) {
      const civil = noonUtcToCivilDate(day.occurredOn);
      const pay = calculateDayPay({
        earnedPence: day.earnedPence,
        logCount: day.logCount,
        weekend: isWeekend(civil),
        weekdayGuaranteePence: user.weekdayGuaranteePence,
        weekendGuaranteePence: user.weekendGuaranteePence,
      });
      incomePence += pay.receivedPence;
      this.addMonth(
        incomeByMonth,
        isoDate(civil).slice(0, 7),
        pay.receivedPence,
      );
    }

    const expenses = await this.prisma.expense.findMany({
      where: { userId, occurredOn },
      select: {
        amountPence: true,
        occurredOn: true,
        category: true,
        receipt: { select: { expenseId: true } },
      },
    });
    const expenseByMonth = new Map<string, number>();
    let expensePence = 0;
    let receiptsFiled = 0;
    for (const expense of expenses) {
      if (expense.receipt) {
        receiptsFiled += 1;
      }
      if (!countsTowardTax(expense.category)) {
        continue;
      }
      expensePence += expense.amountPence;
      this.addMonth(
        expenseByMonth,
        isoDate(noonUtcToCivilDate(expense.occurredOn)).slice(0, 7),
        expense.amountPence,
      );
    }

    return {
      incomePence,
      expensePence,
      taxSetAsidePence: user.taxSetAsidePence,
      incomeByMonth,
      expenseByMonth,
      receiptsFiled,
      receiptsTotal: expenses.length,
    };
  }

  private addMonth(totals: Map<string, number>, month: string, pence: number) {
    totals.set(month, (totals.get(month) ?? 0) + pence);
  }

  private async recent(userId: number): Promise<RecentItem[]> {
    const logs = await this.prisma.treatmentLog.findMany({
      where: { userId },
      orderBy: [{ workDay: { occurredOn: 'desc' } }, { id: 'desc' }],
      select: {
        id: true,
        amountPence: true,
        clientNumber: true,
        client: { select: { name: true, automatic: true } },
        treatmentType: { select: { name: true } },
        workDay: {
          select: {
            occurredOn: true,
            workplace: { select: { id: true, name: true } },
          },
        },
      },
    });
    const expenses = await this.prisma.expense.findMany({
      where: { userId },
      orderBy: [{ occurredOn: 'desc' }, { id: 'desc' }],
      take: RECENT_LIMIT,
      select: {
        id: true,
        occurredOn: true,
        payee: true,
        detail: true,
        amountPence: true,
      },
    });

    return buildRecentActivity(
      logs.map((log) => ({
        id: log.id,
        amountPence: log.amountPence,
        clientNumber: log.clientNumber,
        clientName: log.client.name,
        automatic: log.client.automatic,
        treatmentName: log.treatmentType?.name ?? null,
        occurredOn: noonUtcToCivilDate(log.workDay.occurredOn),
        workplaceId: log.workDay.workplace?.id ?? null,
        workplaceName: log.workDay.workplace?.name ?? null,
      })),
      expenses.map((expense) => ({
        id: expense.id,
        occurredOn: noonUtcToCivilDate(expense.occurredOn),
        payee: expense.payee,
        detail: expense.detail,
        amountPence: expense.amountPence,
      })),
    );
  }
}
