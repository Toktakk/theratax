export interface TreatmentLineInput {
  description: string;
  amountPence: number;
}

export interface InvoiceDayInput {
  occurredOn: string;
  topUpPence: number;
  workplaceRecipient: boolean;
  rows: TreatmentLineInput[];
}

export interface InvoiceLineDraft {
  description: string;
  occurredOn: string;
  amountPence: number;
}

export function treatmentDescription(row: {
  clientName: string;
  treatmentTypeName: string | null;
  hours: number;
  minutes: number;
}): string {
  const typeName =
    row.treatmentTypeName === null ? 'Default rate' : row.treatmentTypeName;
  const duration: string[] = [];
  if (row.hours > 0) {
    duration.push(`${row.hours}h`);
  }
  if (row.minutes > 0) {
    duration.push(`${row.minutes}m`);
  }
  if (duration.length === 0) {
    return `${row.clientName}, ${typeName}`;
  }
  return `${row.clientName}, ${typeName}, ${duration.join(' ')}`;
}

export function buildLines(days: InvoiceDayInput[]): InvoiceLineDraft[] {
  const lines: InvoiceLineDraft[] = [];
  for (const day of days) {
    if (day.rows.length === 0) {
      continue;
    }
    for (const row of day.rows) {
      lines.push({
        description: row.description,
        occurredOn: day.occurredOn,
        amountPence: row.amountPence,
      });
    }
    if (day.workplaceRecipient && day.topUpPence > 0) {
      lines.push({
        description: 'Guarantee top-up',
        occurredOn: day.occurredOn,
        amountPence: day.topUpPence,
      });
    }
  }
  return lines;
}
