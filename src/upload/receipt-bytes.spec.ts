import { receiptContentType } from './receipt-bytes.js';

describe('receipt bytes', () => {
  it('returns application/pdf when the file starts with %PDF- and contains %%EOF', () => {
    const pdf = Buffer.from('%PDF-1.4\n%%EOF\n');
    expect(receiptContentType(pdf)).toBe('application/pdf');
  });

  it('returns null for a plain text file', () => {
    expect(receiptContentType(Buffer.from('plain text\n'))).toBeNull();
  });
});
