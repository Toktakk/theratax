import { invoiceHeader, renderInvoicePdf } from './render-pdf.js';

describe('renderInvoicePdf', () => {
  it('writes the invoice number, the recipient, and the total into the bytes', async () => {
    const bytes = await renderInvoicePdf({
      number: 'INV-0001',
      recipientName: 'Solace Spa',
      amountPence: 10000,
      businessName: 'Emma Cole',
      addressLines: ['12 Quiet Street', 'Bath BA1 1AA'],
      issuedOn: '15-12-2026',
      dueOn: '29-12-2026',
      lines: [
        {
          description: 'Maya Collins, Deep tissue, 1h 30m',
          occurredOn: '18-11-2026',
          amountPence: 3950,
        },
        {
          description: 'Guarantee top-up',
          occurredOn: '18-11-2026',
          amountPence: 6050,
        },
      ],
    });
    const text = Buffer.from(bytes).toString('latin1');
    expect(text).toContain('INV-0001');
    expect(text).toContain('Solace Spa');
    expect(text).toContain('100.00');
    expect(text).toContain('Emma Cole');
  });
});

describe('invoiceHeader', () => {
  it('uses the account name when the business name is missing', () => {
    expect(
      invoiceHeader({
        name: 'Emma Cole',
        businessName: null,
        addressLine1: null,
        addressLine2: '  ',
        city: null,
        postcode: null,
      }),
    ).toEqual({ businessName: 'Emma Cole', addressLines: [] });
  });
});
