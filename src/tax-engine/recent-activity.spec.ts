import {
  buildRecentActivity,
  type RecentActivityLog,
} from './recent-activity.js';

function spaLog(
  id: number,
  amountPence: number,
  clientNumber: number,
  occurredOn = '16-12-2026',
  workplaceName = 'Spa A',
  workplaceId = 1,
): RecentActivityLog {
  return {
    id,
    amountPence,
    clientNumber,
    clientName: `~1-${clientNumber}`,
    automatic: true,
    treatmentName: 'Swedish',
    occurredOn,
    workplaceId,
    workplaceName,
  };
}

describe('buildRecentActivity', () => {
  it('sums automatic workplace clients into one row for that day', () => {
    const rows = buildRecentActivity(
      [1, 2, 3, 4, 5].map((clientNumber) =>
        spaLog(clientNumber, 2500, clientNumber),
      ),
      [],
    );

    expect(rows).toEqual([
      {
        kind: 'treatment',
        occurredOn: '16-12-2026',
        title: 'Spa A',
        detail: '5 clients',
        amountPence: 12500,
      },
    ]);
  });

  it('keeps a named client on a workplace day as a separate row', () => {
    const rows = buildRecentActivity(
      [
        spaLog(1, 2500, 1),
        spaLog(2, 2500, 2),
        {
          id: 9,
          amountPence: 4000,
          clientNumber: 3,
          clientName: 'John',
          automatic: false,
          treatmentName: 'Deep tissue',
          occurredOn: '16-12-2026',
          workplaceId: 1,
          workplaceName: 'Spa A',
        },
      ],
      [],
    );

    expect(rows).toEqual([
      {
        kind: 'treatment',
        occurredOn: '16-12-2026',
        title: 'John',
        detail: 'Deep tissue',
        amountPence: 4000,
      },
      {
        kind: 'treatment',
        occurredOn: '16-12-2026',
        title: 'Spa A',
        detail: '2 clients',
        amountPence: 5000,
      },
    ]);
  });

  it('lists two workplaces on different days as two rows', () => {
    const rows = buildRecentActivity(
      [
        spaLog(2, 8000, 1, '15-12-2026', 'Spa B', 2),
        spaLog(1, 12500, 1, '16-12-2026', 'Spa A', 1),
      ],
      [],
    );

    expect(
      rows.map((row) => [row.occurredOn, row.title, row.amountPence]),
    ).toEqual([
      ['16-12-2026', 'Spa A', 12500],
      ['15-12-2026', 'Spa B', 8000],
    ]);
  });

  it('includes every workplace client before keeping the ten newest rows', () => {
    const logs = Array.from({ length: 11 }, (_, index) =>
      spaLog(index + 1, 1000, index + 1, '16-12-2026'),
    );
    logs.push({
      id: 20,
      amountPence: 4000,
      clientNumber: 1,
      clientName: 'John',
      automatic: false,
      treatmentName: 'Deep tissue',
      occurredOn: '15-12-2026',
      workplaceId: null,
      workplaceName: null,
    });

    const rows = buildRecentActivity(logs, []);

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      title: 'Spa A',
      amountPence: 11000,
      detail: '11 clients',
    });
    expect(rows[1]).toMatchObject({ title: 'John', amountPence: 4000 });
  });

  it('leaves expenses as their own rows and places them after treatments on the same day', () => {
    const rows = buildRecentActivity(
      [spaLog(4, 12500, 1)],
      [
        {
          id: 8,
          occurredOn: '16-12-2026',
          payee: 'Boots',
          detail: 'Massage oil',
          amountPence: 1200,
        },
      ],
    );

    expect(rows.map((row) => row.kind)).toEqual(['treatment', 'expense']);
    expect(rows[1]).toMatchObject({ title: 'Boots', amountPence: 1200 });
  });
});
