import { buildLines, treatmentDescription } from './build-lines.js';

const row = {
  description: 'Maya Collins, Deep tissue, 1h 30m',
  amountPence: 3950,
};

describe('buildLines', () => {
  it('adds a workplace guarantee line after the treatment row', () => {
    const lines = buildLines([
      {
        occurredOn: '18-11-2026',
        topUpPence: 6050,
        workplaceRecipient: true,
        rows: [row],
      },
    ]);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toEqual({
      description: row.description,
      occurredOn: '18-11-2026',
      amountPence: 3950,
    });
    expect(lines[1]).toEqual({
      description: 'Guarantee top-up',
      occurredOn: '18-11-2026',
      amountPence: 6050,
    });
    expect(lines.reduce((sum, line) => sum + line.amountPence, 0)).toBe(10000);
  });

  it('omits the guarantee line for a client', () => {
    const lines = buildLines([
      {
        occurredOn: '18-11-2026',
        topUpPence: 6050,
        workplaceRecipient: false,
        rows: [row],
      },
    ]);
    expect(lines).toEqual([
      {
        description: row.description,
        occurredOn: '18-11-2026',
        amountPence: 3950,
      },
    ]);
  });

  it('returns nothing for a date with no row, even when top-up is passed in', () => {
    const lines = buildLines([
      {
        occurredOn: '18-11-2026',
        topUpPence: 6050,
        workplaceRecipient: true,
        rows: [],
      },
    ]);
    expect(lines).toEqual([]);
  });
});

describe('treatmentDescription', () => {
  it('names the client, the treatment, and the hours and minutes', () => {
    expect(
      treatmentDescription({
        clientName: 'Maya Collins',
        treatmentTypeName: 'Deep tissue',
        hours: 1,
        minutes: 30,
      }),
    ).toBe('Maya Collins, Deep tissue, 1h 30m');
  });

  it('uses Default rate and drops a zero hours or minutes part', () => {
    expect(
      treatmentDescription({
        clientName: 'Maya Collins',
        treatmentTypeName: null,
        hours: 0,
        minutes: 45,
      }),
    ).toBe('Maya Collins, Default rate, 45m');
    expect(
      treatmentDescription({
        clientName: 'Maya Collins',
        treatmentTypeName: 'Deep tissue',
        hours: 2,
        minutes: 0,
      }),
    ).toBe('Maya Collins, Deep tissue, 2h');
  });
});
