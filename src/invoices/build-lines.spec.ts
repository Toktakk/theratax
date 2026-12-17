import { buildLines, treatmentDescription } from './build-lines.js';

const row = {
  description: 'Maya Collins, Deep tissue, 1h 30m',
  amountPence: 3950,
};

describe('buildLines', () => {
  it('folds a workplace day into one client-count line, including the guarantee', () => {
    const lines = buildLines([
      {
        occurredOn: '16-12-2026',
        topUpPence: 2300,
        workplaceRecipient: true,
        rows: [
          { description: 'Client 1, Deep tissue, 2h', amountPence: 5000 },
          { description: 'Client 2, Default rate, 1h', amountPence: 2700 },
        ],
      },
    ]);
    expect(lines).toEqual([
      {
        description: '2 clients',
        occurredOn: '16-12-2026',
        amountPence: 10000,
      },
    ]);
  });

  it('uses the singular when a workplace day has one client', () => {
    const lines = buildLines([
      {
        occurredOn: '18-11-2026',
        topUpPence: 6050,
        workplaceRecipient: true,
        rows: [row],
      },
    ]);
    expect(lines).toEqual([
      {
        description: '1 client',
        occurredOn: '18-11-2026',
        amountPence: 10000,
      },
    ]);
  });

  it('keeps a workplace day that earned the guarantee as the treatment total', () => {
    const lines = buildLines([
      {
        occurredOn: '17-12-2026',
        topUpPence: 0,
        workplaceRecipient: true,
        rows: [
          { description: 'Client 1, Deep tissue, 2h', amountPence: 7500 },
        ],
      },
    ]);
    expect(lines).toEqual([
      {
        description: '1 client',
        occurredOn: '17-12-2026',
        amountPence: 7500,
      },
    ]);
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
