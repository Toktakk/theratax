import { clientLabel } from '../treatments/client-label.js';
import { isoDate } from './tax-year.js';

export const RECENT_LIMIT = 10;

export type RecentActivityLog = {
  id: number;
  amountPence: number;
  clientNumber: number;
  clientName: string;
  automatic: boolean;
  treatmentName: string | null;
  occurredOn: string;
  workplaceId: number | null;
  workplaceName: string | null;
};

export type RecentActivityExpense = {
  id: number;
  occurredOn: string;
  payee: string;
  detail: string;
  amountPence: number;
};

export type RecentActivityRow = {
  kind: 'treatment' | 'expense';
  occurredOn: string;
  title: string;
  detail: string;
  amountPence: number;
};

type PendingRow = RecentActivityRow & {
  iso: string;
  id: number;
};

export function clientCountDetail(count: number): string {
  return count === 1 ? '1 client' : `${count} clients`;
}

export function buildRecentActivity(
  logs: RecentActivityLog[],
  expenses: RecentActivityExpense[],
  limit = RECENT_LIMIT,
): RecentActivityRow[] {
  const rows: PendingRow[] = [];
  const workplaceRows = new Map<string, PendingRow & { clientCount: number }>();

  for (const log of logs) {
    const iso = isoDate(log.occurredOn);
    if (log.automatic && log.workplaceId != null && log.workplaceName) {
      const key = `${iso}:${log.workplaceId}`;
      const existing = workplaceRows.get(key);
      if (existing) {
        existing.amountPence += log.amountPence;
        existing.clientCount += 1;
        existing.detail = clientCountDetail(existing.clientCount);
        existing.id = Math.max(existing.id, log.id);
        continue;
      }
      const row = {
        kind: 'treatment' as const,
        occurredOn: log.occurredOn,
        title: log.workplaceName,
        detail: clientCountDetail(1),
        amountPence: log.amountPence,
        iso,
        id: log.id,
        clientCount: 1,
      };
      workplaceRows.set(key, row);
      rows.push(row);
      continue;
    }
    rows.push({
      kind: 'treatment',
      occurredOn: log.occurredOn,
      title: clientLabel(
        { name: log.clientName, automatic: log.automatic },
        log.clientNumber,
      ),
      detail: log.treatmentName ?? 'Default rate',
      amountPence: log.amountPence,
      iso,
      id: log.id,
    });
  }

  for (const expense of expenses) {
    const iso = isoDate(expense.occurredOn);
    rows.push({
      kind: 'expense',
      occurredOn: expense.occurredOn,
      title: expense.payee,
      detail: expense.detail,
      amountPence: expense.amountPence,
      iso,
      id: expense.id,
    });
  }

  rows.sort((left, right) => {
    if (left.iso !== right.iso) {
      return right.iso.localeCompare(left.iso);
    }
    if (left.kind !== right.kind) {
      return left.kind === 'treatment' ? -1 : 1;
    }
    return right.id - left.id;
  });

  return rows.slice(0, limit).map((row) => ({
    kind: row.kind,
    occurredOn: row.occurredOn,
    title: row.title,
    detail: row.detail,
    amountPence: row.amountPence,
  }));
}
