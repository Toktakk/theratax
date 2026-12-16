import { randomBytes } from 'node:crypto';

/** Crockford base32, without I, L, O, or U, so a code is easy to read aloud. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * A unique invoice reference for one issue date, such as TX-261216-7K3M9Q.
 * This is not a counter. Two calls on the same day differ in the last six characters.
 */
export function invoiceCode(
  issuedOn: string,
  bytes: Uint8Array = randomBytes(6),
): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(issuedOn);
  const stamp = match ? `${match[3].slice(2)}${match[2]}${match[1]}` : '000000';
  let suffix = '';
  for (let index = 0; index < 6; index += 1) {
    suffix += ALPHABET[(bytes[index] ?? 0) % ALPHABET.length];
  }
  return `TX-${stamp}-${suffix}`;
}
