import { inflateSync } from 'node:zlib';
import { addressLines, invoiceHeader, renderInvoicePdf } from './render-pdf.js';

function pdfText(bytes: Uint8Array): string {
  const raw = Buffer.from(bytes);
  const latin = raw.toString('latin1');
  const streams = [...latin.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)];
  let inflated = '';
  for (const match of streams) {
    const start = match.index + match[0].indexOf(match[1]);
    const chunk = raw.subarray(start, start + match[1].length);
    try {
      inflated += inflateSync(chunk).toString('latin1');
    } catch {
      inflated += match[1];
    }
  }
  const combined = latin + inflated;
  const decoded = [...combined.matchAll(/<([0-9A-Fa-f\s]+)>/g)]
    .map((match) => {
      const hex = match[1].replace(/\s+/g, '');
      if (hex.length % 2 !== 0) return '';
      return Buffer.from(hex, 'hex').toString('latin1');
    })
    .join('');
  return combined + decoded;
}

describe('renderInvoicePdf', () => {
  it('writes the invoice number, the recipient, and the total into the bytes', async () => {
    const bytes = await renderInvoicePdf({
      number: 'TX-261215-7K3M9Q',
      recipientName: 'Solace Spa',
      recipientAddressLines: ['12 Quiet Street', 'Bath BA1 1AA'],
      amountPence: 10000,
      businessName: 'Emma Cole',
      addressLines: ['12 Quiet Street', 'Bath BA1 1AA'],
      email: 'emma@theratax.co.uk',
      issuedOn: '15-12-2026',
      dueOn: '29-12-2026',
      periodStart: '18-11-2026',
      periodEnd: '18-11-2026',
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
    const text = pdfText(bytes);
    expect(text).toContain('TX-261215-7K3M9Q');
    expect(text).toContain('Solace Spa');
    expect(text).toContain('12 Quiet Street');
    expect(text).toContain('Bath BA1 1AA');
    expect(text).toContain('100.00');
    expect(text).toContain('Emma Cole');
    expect(text).toContain('INVOICE');
    expect(text).toContain('INVOICE TO');
    expect(text).toContain('Date of supply');
    expect(text).toContain('15 December 2026');
    expect(text).toContain('TOTAL DUE');
    expect(text).toContain('not a VAT invoice');
    expect(text).toContain('pounds sterling (GBP)');
    expect(text).toContain('United Kingdom');
  });
});

describe('addressLines', () => {
  it('joins city and postcode and skips a blank line', () => {
    expect(
      addressLines({
        addressLine1: ' 12 Quiet Street ',
        addressLine2: '  ',
        city: 'Bath',
        postcode: 'BA1 1AA',
      }),
    ).toEqual(['12 Quiet Street', 'Bath BA1 1AA']);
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
