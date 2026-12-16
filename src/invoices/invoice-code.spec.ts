import { invoiceCode } from './invoice-code.js';

describe('invoiceCode', () => {
  it('uses the issue date and a readable code, not a sequence', () => {
    const code = invoiceCode('16-12-2026', Uint8Array.of(0, 1, 10, 17, 20, 31));
    expect(code).toBe('TX-261216-01AHMZ');
    expect(code).not.toMatch(/^INV-/);
    expect(code).toMatch(/^TX-\d{6}-[0-9A-HJKMNP-TV-Z]{6}$/);
  });

  it('does not repeat a code for the same day', () => {
    const codes = new Set(
      Array.from({ length: 200 }, () => invoiceCode('18-11-2026')),
    );
    expect(codes.size).toBe(200);
    for (const code of codes) {
      expect(code.startsWith('TX-261118-')).toBe(true);
      expect(code).not.toBe('INV-0001');
    }
  });
});
