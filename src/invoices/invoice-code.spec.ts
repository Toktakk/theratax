import { invoiceCode } from './invoice-code.js';

describe('invoiceCode', () => {
  it('uses a short readable code, not a date or a sequence', () => {
    const code = invoiceCode(Uint8Array.of(0, 1, 10, 17, 20, 31));
    expect(code).toBe('TX-01AHMZ');
    expect(code).not.toMatch(/^INV-/);
    expect(code).not.toMatch(/\d{6}/);
    expect(code).toMatch(/^TX-[0-9A-HJKMNP-TV-Z]{6}$/);
  });

  it('does not repeat a code', () => {
    const codes = new Set(Array.from({ length: 200 }, () => invoiceCode()));
    expect(codes.size).toBe(200);
    for (const code of codes) {
      expect(code).toMatch(/^TX-[0-9A-HJKMNP-TV-Z]{6}$/);
      expect(code).not.toBe('INV-0001');
    }
  });
});
