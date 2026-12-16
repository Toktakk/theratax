import { randomBytes } from 'node:crypto';

/** Crockford base32, without I, L, O, or U, so a code is easy to read aloud. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * A unique invoice reference, such as TX-7K3M9Q.
 * This is not a counter. The issued date stays on the invoice, not in the code.
 */
export function invoiceCode(bytes: Uint8Array = randomBytes(6)): string {
  let suffix = '';
  for (let index = 0; index < 6; index += 1) {
    suffix += ALPHABET[(bytes[index] ?? 0) % ALPHABET.length];
  }
  return `TX-${suffix}`;
}
